import { getDb } from "../db/client";
import {
  organizations,
  posts,
  announcements,
  events,
  awarenessArticles,
} from "../db/schema";
import { and, desc, eq, isNull, or, ilike, sql } from "drizzle-orm";
import { optionalEnv } from "../env";

/**
 * SafePath AI assistant — organization-specific content intelligence.
 *
 * Retrieval-augmented: the assistant may only use data that is actually
 * published in the database. It links to the sources it used, clearly
 * distinguishes missing information, and never invents services, contact
 * details or emergency numbers. Credentials stay server-side; if AI_API_KEY
 * is not configured the rest of the application keeps working.
 */

const SYSTEM_PROMPT = `You are the SafePath Ethiopia assistant. SafePath connects women and girls in Ethiopia with verified support organizations (legal aid, healthcare, counseling, protection, emergency support).

Rules you must never break:
- Answer ONLY using the CONTEXT provided with each question. If the context does not contain the answer, say exactly: "The published information for this organization does not cover that yet." Never invent services, phone numbers, addresses, dates or announcements.
- You are discussing specific organizations; name the organization you are describing.
- Never provide legal, medical or professional advice — describe only what organizations publish, and recommend contacting the organization or a professional.
- Never give emergency numbers. If asked, tell the user to open the Emergency page in the app.
- Be concise (max ~180 words), warm and practical. Reply in the language of the question.
- When your answer draws on specific sources, list their titles at the end under "Sources:".`;

export interface AiSource {
  title: string;
  url: string;
}

export interface AiResult {
  configured: boolean;
  answer?: string;
  sources?: AiSource[];
  message?: string;
}

function aiConfig(): { apiKey: string; baseUrl: string; model: string } | null {
  const apiKey = optionalEnv("AI_API_KEY");
  if (!apiKey) return null;
  return {
    apiKey,
    baseUrl: (optionalEnv("AI_BASE_URL") || "https://api.openai.com/v1").replace(/\/$/, ""),
    model: optionalEnv("AI_MODEL") || "gpt-4o-mini",
  };
}

function orgLink(slug: string): string {
  return `/organizations/${slug}`;
}

/** Build the retrieval context for one organization (published content only). */
export async function buildOrgContext(orgSlug: string): Promise<{
  context: string;
  sources: AiSource[];
} | null> {
  const db = getDb();
  const [org] = await db
    .select()
    .from(organizations)
    .where(and(eq(organizations.slug, orgSlug), isNull(organizations.deletedAt)))
    .limit(1);
  if (!org) return null;

  const sources: AiSource[] = [{ title: `${org.name} — profile`, url: orgLink(org.slug) }];
  const lines: string[] = [];
  lines.push(
    `ORGANIZATION: ${org.name} (slug: ${org.slug})\n` +
      `Status: ${org.status}. Location: ${org.city}, ${org.region}. Category: ${org.categorySlug}.\n` +
      `Description: ${org.description}\n` +
      `Phone: ${org.phone ?? "not published"}; Email: ${org.email}; Website: ${org.website ?? "not published"}.\n` +
      `Services/activities: ${[org.activities].filter(Boolean).join(" ") || "see profile"}.\n` +
      `Target communities: ${org.targetCommunities ?? "not published"}.`
  );

  const orgPosts = await db
    .select({ title: posts.title, summary: posts.summary, content: posts.content, slug: posts.slug, publishedAt: posts.publishedAt })
    .from(posts)
    .where(and(eq(posts.orgId, org.id), eq(posts.status, "published")))
    .orderBy(desc(posts.publishedAt))
    .limit(8);
  for (const p of orgPosts) {
    lines.push(`POST (${p.publishedAt?.toISOString().slice(0, 10) ?? "recent"}): ${p.title} — ${p.summary ?? p.content.slice(0, 400)}`);
    sources.push({ title: p.title, url: `${orgLink(org.slug)}?tab=posts` });
  }

  const orgAnn = await db
    .select({ title: announcements.title, description: announcements.description, priority: announcements.priority })
    .from(announcements)
    .where(and(eq(announcements.orgId, org.id), eq(announcements.status, "published")))
    .orderBy(desc(announcements.publishedAt))
    .limit(8);
  for (const a of orgAnn) {
    lines.push(`ANNOUNCEMENT (${a.priority}): ${a.title} — ${a.description.slice(0, 300)}`);
    sources.push({ title: a.title, url: `${orgLink(org.slug)}?tab=posts` });
  }

  const orgEvents = await db
    .select({ title: events.title, slug: events.slug, eventDate: events.eventDate, mode: events.mode, city: events.city, venue: events.venue })
    .from(events)
    .where(and(eq(events.orgId, org.id), isNull(events.deletedAt)))
    .orderBy(desc(events.eventDate))
    .limit(8);
  for (const e of orgEvents) {
    lines.push(`EVENT (${e.eventDate}, ${e.mode}${e.city ? `, ${e.city}` : ""}${e.venue ? ` @ ${e.venue}` : ""}): ${e.title}`);
    sources.push({ title: e.title, url: `/events/${e.slug}` });
  }

  const orgArticles = await db
    .select({ title: awarenessArticles.title, category: awarenessArticles.category, content: awarenessArticles.content, slug: awarenessArticles.slug })
    .from(awarenessArticles)
    .where(and(eq(awarenessArticles.orgId, org.id), eq(awarenessArticles.status, "published")))
    .limit(8);
  for (const a of orgArticles) {
    lines.push(`AWARENESS ARTICLE (${a.category}): ${a.title} — ${a.content.slice(0, 300)}`);
    sources.push({ title: a.title, url: `/awareness/${a.slug}` });
  }

  return { context: `${SYSTEM_PROMPT}\n\nCONTEXT:\n${lines.join("\n")}`, sources };
}

/** Keyword search over the verified directory to ground recommendation questions. */
export async function buildDirectoryContext(question: string, limit = 5): Promise<{
  context: string;
  sources: AiSource[];
}> {
  const db = getDb();
  const term = `%${question.replace(/[%_]/g, "").slice(0, 60)}%`;
  const keywords = question.split(/\s+/).filter((w) => w.length > 2).slice(0, 4);
  const conditions = keywords.length
    ? or(
        ...keywords.map((k) =>
          or(
            ilike(organizations.name, `%${k}%`),
            ilike(organizations.description, `%${k}%`),
            ilike(organizations.city, `%${k}%`),
            ilike(organizations.categorySlug, `%${k}%`)
          )
        )
      )
    : ilike(organizations.description, term);

  const rows = await db
    .select({
      slug: organizations.slug,
      name: organizations.name,
      city: organizations.city,
      region: organizations.region,
      categorySlug: organizations.categorySlug,
      description: organizations.description,
      status: organizations.status,
    })
    .from(organizations)
    .where(and(eq(organizations.status, "verified"), isNull(organizations.deletedAt), conditions))
    .orderBy(sql`random()`)
    .limit(limit);

  const sources: AiSource[] = rows.map((r) => ({ title: r.name, url: orgLink(r.slug) }));
  const list = rows
    .map((r) => `- ${r.name} [${r.categorySlug}] — ${r.city}, ${r.region}. ${r.description.slice(0, 200)}`)
    .join("\n");
  return {
    context:
      `${SYSTEM_PROMPT}\n\nCONTEXT — verified organizations currently in the directory:\n` +
      (list || "No organizations matched the question keywords."),
    sources,
  };
}

async function callProvider(
  cfg: { apiKey: string; baseUrl: string; model: string },
  context: string,
  question: string,
  history: { role: "user" | "assistant"; content: string }[] = []
): Promise<string> {
  const res = await fetch(`${cfg.baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${cfg.apiKey}`,
    },
    body: JSON.stringify({
      model: cfg.model,
      temperature: 0.3,
      max_tokens: 600,
      messages: [
        { role: "system", content: context },
        ...history.slice(-6),
        { role: "user", content: question },
      ],
    }),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`AI provider error (${res.status}): ${detail.slice(0, 200)}`);
  }
  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const answer = data.choices?.[0]?.message?.content?.trim();
  if (!answer) throw new Error("AI provider returned an empty answer");
  return answer;
}

async function callSandboxProvider(
  context: string,
  question: string,
  history: { role: "user" | "assistant"; content: string }[]
): Promise<string> {
  // Development/preview fallback: use the locally available Z-AI gateway when
  // it is installed in this environment. It is intentionally NOT a production
  // dependency — on Vercel the module is absent and the honest
  // "AI assistant is not configured" message is returned instead (or the
  // OpenAI-compatible provider above once AI_API_KEY is set).
  // Non-literal specifier keeps tsc happy on builds where the optional
  // sandbox-only module is not installed at all (e.g. Vercel CI).
  const specifier = ["z-ai-web-dev", "sdk"].join("-");
  const mod = (await import(specifier)) as {
    default: {
      create: () => Promise<{
        chat: {
          completions: {
            create: (args: unknown) => Promise<{
              choices?: { message?: { content?: string } }[];
            }>;
          };
        };
      }>;
    };
  };
  const zai = await mod.default.create();
  const completion = await zai.chat.completions.create({
    temperature: 0.3,
    maxTokens: 600,
    messages: [
      { role: "system", content: context },
      ...history.slice(-6),
      { role: "user", content: question },
    ],
  });
  const answer = completion.choices?.[0]?.message?.content?.trim();
  if (!answer) throw new Error("AI provider returned an empty answer");
  return answer;
}

export async function askAssistant(input: {
  question: string;
  orgSlug?: string;
  history?: { role: "user" | "assistant"; content: string }[];
}): Promise<AiResult> {
  const cfg = aiConfig();

  let grounded;
  if (input.orgSlug) {
    grounded = await buildOrgContext(input.orgSlug);
    if (!grounded) throw new Error("Organization not found");
  } else {
    grounded = await buildDirectoryContext(input.question);
  }

  if (cfg) {
    const answer = await callProvider(cfg, grounded.context, input.question, input.history);
    return { configured: true, answer, sources: grounded.sources };
  }

  try {
    const answer = await callSandboxProvider(grounded.context, input.question, input.history ?? []);
    return { configured: true, answer, sources: grounded.sources };
  } catch (err) {
    console.error("[ai] sandbox provider unavailable:", (err as Error).message);
    return {
      configured: false,
      message:
        "AI assistant is not configured. Set AI_API_KEY (and optionally AI_BASE_URL / AI_MODEL) in the server environment, then restart. Everything else in SafePath keeps working without it.",
    };
  }
}
