import {
  json,
  readJsonBody,
  HttpError,
  route,
  type ApiRequest,
  type ApiResponse,
} from "@shared/server/http";
import { requireOrg } from "@shared/server/auth";
import { enforceRateLimit } from "@shared/server/ratelimit";
import { uploadSchema } from "@shared/schemas";
import { putFile, publicUrlFor } from "@shared/server/storage";
import { getDb } from "@shared/db/client";
import { organizations } from "@shared/db/schema";
import { eq } from "drizzle-orm";

/**
 * POST /api/uploads — authenticated file upload.
 * - license documents: private, owner+admin access only, never a public URL
 * - logos / covers / images / event media: public, referenced by URL
 * Body: JSON {kind, fileName, mime, dataBase64, visibility}
 * Max size 3 MB (serverless body limits). Video belongs in a video provider,
 * not in this endpoint or the database.
 */
export default async function handler(req: ApiRequest, res: ApiResponse) {
  return route(async () => {
    if (req.method !== "POST") throw new HttpError(405, "Method not allowed");
    const auth = await requireOrg(req);
    enforceRateLimit(req, "upload");

    const input = uploadSchema.parse(await readJsonBody(req));
    const visibility = input.kind === "license" ? "private" : "public";
    const upload = await putFile({
      kind: input.kind,
      orgId: auth.orgId,
      fileName: input.fileName,
      mime: input.mime,
      dataBase64: input.dataBase64,
      visibility,
    });

    // Keep the organization's logo/cover fields in sync when the UI asks
    if (input.kind === "logo" || input.kind === "cover") {
      const url = publicUrlFor(upload);
      await getDb()
        .update(organizations)
        .set({ [input.kind === "logo" ? "logoUrl" : "coverUrl"]: url, updatedAt: new Date() })
        .where(eq(organizations.id, auth.orgId));
    }

    json(res, 201, {
      upload: {
        id: upload.id,
        kind: upload.kind,
        fileName: upload.fileName,
        mime: upload.mime,
        sizeBytes: upload.sizeBytes,
        url: publicUrlFor(upload),
        visibility: upload.visibility,
      },
    });
  })(req, res);
}
