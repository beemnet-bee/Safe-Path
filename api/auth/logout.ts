import {
  json,
  clearAuthCookie,
  HttpError,
  route,
  type ApiRequest,
  type ApiResponse,
} from "@shared/server/http";

/** POST /api/auth/logout — clears the auth cookie. */
export default async function handler(req: ApiRequest, res: ApiResponse) {
  return route(async () => {
    if (req.method !== "POST") throw new HttpError(405, "Method not allowed");
    clearAuthCookie(res);
    json(res, 200, { ok: true });
  })(req, res);
}
