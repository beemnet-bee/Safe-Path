import fs from "node:fs/promises";
import path from "node:path";
import { getDb } from "../db/client";
import { uploads, type UploadRow } from "../db/schema";
import { eq } from "drizzle-orm";
import { HttpError, type ApiRequest } from "./http";
import { MAX_UPLOAD_BYTES, ALLOWED_IMAGE_MIME, ALLOWED_DOCUMENT_MIME, type UploadKind } from "../constants";
import { randomBytes } from "node:crypto";

/**
 * File storage abstraction.
 *
 * - Production (Vercel Blob): stores files in the project's Blob store.
 *   The raw blob URL is never returned for private documents — access goes
 *   through the authenticated /api/uploads/[id] endpoint only.
 * - Local development: stores files under ./data/uploads with unguessable
 *   names, also served only through /api/uploads/[id].
 *
 * Metadata (kind, owner, size, visibility) lives in the `uploads` table.
 */

const LOCAL_DIR = process.env.LOCAL_UPLOAD_DIR || path.resolve(process.cwd(), "data/uploads");

function hasBlobToken(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

function extFor(mime: string): string {
  switch (mime) {
    case "image/png": return ".png";
    case "image/jpeg": return ".jpg";
    case "image/webp": return ".webp";
    case "application/pdf": return ".pdf";
    default: return ".bin";
  }
}

export interface PutFileInput {
  kind: UploadKind;
  orgId?: string | null;
  fileName: string;
  mime: string;
  /** base64-encoded content (no data: prefix) */
  dataBase64: string;
  visibility: "public" | "private";
}

export async function putFile(input: PutFileInput): Promise<UploadRow> {
  const allowed =
    input.kind === "license" ? ALLOWED_DOCUMENT_MIME : ALLOWED_IMAGE_MIME;
  if (!allowed.includes(input.mime)) {
    throw new HttpError(400, `Unsupported file type: ${input.mime}. Allowed: ${allowed.join(", ")}`);
  }
  const buffer = Buffer.from(input.dataBase64, "base64");
  if (!buffer.length) throw new HttpError(400, "Empty file");
  if (buffer.length > MAX_UPLOAD_BYTES) {
    throw new HttpError(400, `File too large. Maximum ${Math.floor(MAX_UPLOAD_BYTES / 1024 / 1024)} MB.`);
  }

  const key = `${Date.now()}-${randomBytes(8).toString("hex")}${extFor(input.mime)}`;
  let storage = "local";
  let storageKey = "";

  if (hasBlobToken()) {
    const { put } = await import("@vercel/blob");
    const blob = await put(`safepath/${input.kind}/${key}`, buffer, {
      access: "public",
      contentType: input.mime,
      addRandomSuffix: false,
      token: process.env.BLOB_READ_WRITE_TOKEN,
    });
    storage = "blob";
    storageKey = blob.url;
  } else {
    await fs.mkdir(LOCAL_DIR, { recursive: true });
    await fs.writeFile(path.join(LOCAL_DIR, key), buffer);
    storage = "local";
    storageKey = key;
  }

  const db = getDb();
  const [row] = await db
    .insert(uploads)
    .values({
      orgId: input.orgId ?? null,
      kind: input.kind,
      fileName: input.fileName.slice(0, 250),
      mime: input.mime,
      sizeBytes: buffer.length,
      storage,
      storageKey,
      visibility: input.visibility,
    })
    .returning();
  return row;
}

/** URL exposed through the API. Private files are ALWAYS proxied with auth checks. */
export function publicUrlFor(upload: UploadRow): string {
  if (upload.visibility === "public" && upload.storage === "blob") return upload.storageKey;
  return `/api/uploads/${upload.id}`;
}

/** Read file bytes (storage agnostic) — used by the authenticated download endpoint. */
export async function readFileBytes(upload: UploadRow): Promise<Buffer> {
  if (upload.storage === "blob") {
    const res = await fetch(upload.storageKey);
    if (!res.ok) throw new HttpError(404, "File not found in object storage");
    return Buffer.from(await res.arrayBuffer());
  }
  const file = path.join(LOCAL_DIR, path.basename(upload.storageKey));
  return fs.readFile(file);
}

/** Load an upload row and enforce access rules. */
export async function getAuthorizedUpload(
  req: ApiRequest,
  id: string,
  auth: { role?: string; orgId?: string } | null
): Promise<UploadRow> {
  const db = getDb();
  const [row] = await db.select().from(uploads).where(eq(uploads.id, id)).limit(1);
  if (!row) throw new HttpError(404, "File not found");
  if (row.visibility === "public") return row;
  const isOwner = auth?.orgId && auth.orgId === row.orgId;
  const isAdmin = auth?.role === "admin";
  if (!isOwner && !isAdmin) throw new HttpError(403, "This document is private");
  return row;
}
