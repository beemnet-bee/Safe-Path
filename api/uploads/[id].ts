import {
  HttpError,
  route,
  applyCors,
  type ApiRequest,
  type ApiResponse,
} from "@shared/server/http";
import { getAuth } from "@shared/server/auth";
import { getAuthorizedUpload, readFileBytes } from "@shared/server/storage";

/**
 * GET /api/uploads/[id] — controlled download endpoint.
 * Public files (images) stream for anyone; PRIVATE files (license documents)
 * are only served to the owning organization or an administrator. Original
 * license documents therefore have no public URL at any time.
 */
export default async function handler(req: ApiRequest, res: ApiResponse) {
  return route(async () => {
    if (req.method !== "GET") throw new HttpError(405, "Method not allowed");
    applyCors(req, res);
    const id = String((req as unknown as { __params?: Record<string, string> }).__params?.id ?? "");
    if (!id) throw new HttpError(400, "Missing file id");

    const auth = await getAuth(req);
    const upload = await getAuthorizedUpload(req, id, auth);
    const bytes = await readFileBytes(upload);

    res.statusCode = 200;
    res.setHeader("Content-Type", upload.mime);
    res.setHeader("Content-Length", String(bytes.length));
    res.setHeader("Content-Disposition", `inline; filename="${encodeURIComponent(upload.fileName)}"`);
    res.setHeader("Cache-Control", "private, max-age=60");
    res.end(bytes);
  })(req, res);
}
