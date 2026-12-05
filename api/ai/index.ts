import {
  json,
  readJsonBody,
  HttpError,
  route,
  type ApiRequest,
  type ApiResponse,
} from "@shared/server/http";
import { enforceRateLimit } from "@shared/server/ratelimit";
import { aiRequestSchema } from "@shared/schemas";
import { askAssistant } from "@shared/server/ai";

/**
 * POST /api/ai — organization-specific AI assistant (retrieval-augmented).
 * - mode "chat": answer questions about an organization (orgSlug) or
 *   recommend organizations from the verified directory.
 * - mode "summarize_org": summarize an organization's profile, posts and history.
 *
 * Credentials stay on the server. When AI_API_KEY is not configured the
 * endpoint responds with configured:false and the UI explains how to enable it.
 */
export default async function handler(req: ApiRequest, res: ApiResponse) {
  return route(async () => {
    if (req.method !== "POST") throw new HttpError(405, "Method not allowed");
    enforceRateLimit(req, "ai");

    const input = aiRequestSchema.parse(await readJsonBody(req));
    let question = input.question.trim();
    if (input.mode === "summarize_org") {
      question = question || "Summarize this organization: what it does, its services and recent activity.";
      if (input.orgSlug) {
        question = `Summarize the organization below. ${question}`;
      }
    }

    try {
      const result = await askAssistant({
        question,
        orgSlug: input.orgSlug,
        history: input.history,
      });
      json(res, 200, result);
    } catch (err) {
      if (err instanceof HttpError) throw err;
      console.error("[ai] error:", err);
      json(res, 502, {
        configured: true,
        error: "AI_UPSTREAM",
        message: "The AI service could not be reached. Please try again in a moment.",
      });
    }
  })(req, res);
}
