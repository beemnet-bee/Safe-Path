import { useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { contentService, type ArticleItem } from "../services/content";
import { ArticleCard } from "../components/content/ContentCards";
import { EmptyState, Pagination, Spinner } from "../components/common/ui";
import { formatDate } from "../utils/format";

const CATEGORIES = [
  "Domestic violence",
  "Gender-based violence",
  "Women's rights",
  "Legal awareness",
  "Health awareness",
  "Mental health",
  "Personal safety",
  "How to seek assistance",
  "Prevention & community education",
  "Mental health",
];

export function Awareness() {
  useDocumentTitle("Awareness & Education");
  const [params, setParams] = useSearchParams();
  const category = params.get("category") ?? "";
  const [page, setPage] = useState(1);

  const q = useQuery({
    queryKey: ["articles", "library", category, page],
    queryFn: () => contentService.articles({ category: category || undefined, page, pageSize: 9 }),
    placeholderData: keepPreviousData,
  });

  return (
    <>
      <div className="container page-title-block">
        <span className="eyebrow">Learn</span>
        <h1>Awareness & educational content</h1>
        <p className="lede">
          Practical knowledge from organizations working on the ground — open to everyone, no registration needed. Educational content is
          clearly distinguished from professional medical or legal advice.
        </p>
      </div>

      <section className="section" style={{ paddingTop: 24 }}>
        <div className="container">
          <div className="chip-row" style={{ marginBottom: 26 }}>
            <button className={category ? "chip" : "chip active"} onClick={() => { const n = new URLSearchParams(params); n.delete("category"); setParams(n, { replace: true }); }}>
              All topics
            </button>
            {[...new Set(CATEGORIES)].map((c) => (
              <button
                key={c}
                className={category === c ? "chip active" : "chip"}
                onClick={() => { const n = new URLSearchParams(params); if (category === c) n.delete("category"); else n.set("category", c); setParams(n, { replace: true }); }}
              >
                {c}
              </button>
            ))}
          </div>

          {q.isLoading && <Spinner block />}
          <div className="grid-3">
            {(q.data?.articles ?? []).map((a) => (
              <ArticleCard key={a.id} article={a} />
            ))}
          </div>
          {q.data && q.data.articles.length === 0 && <EmptyState title="No articles in this topic yet" />}
          {q.data && <Pagination page={q.data.pagination.page} totalPages={Math.ceil(q.data.pagination.total / 9)} onChange={setPage} />}
        </div>
      </section>
    </>
  );
}

export function AwarenessArticle() {
  const { slug = "" } = useParams();
  const q = useQuery({ queryKey: ["article", slug], queryFn: () => contentService.article(slug), retry: false });
  const a = q.data?.article as ArticleItem | undefined;
  useDocumentTitle(a?.title ?? "Awareness article");

  if (q.isLoading) return <Spinner block />;
  if (q.isError || !a) {
    return (
      <div className="container section">
        <EmptyState title="Article not found" action={<Link to="/awareness" className="btn btn-primary">Back to awareness</Link>} />
      </div>
    );
  }

  return (
    <article className="container section" style={{ maxWidth: 800 }}>
      <div className="cc-meta" style={{ marginBottom: 14 }}>
        <span className="badge">{a.category}</span>
        {a.language === "am" && <span className="badge badge-info">አማርኛ</span>}
        <span>{formatDate(a.publishedAt ?? a.createdAt)}</span>
      </div>
      <h1 style={{ fontSize: "clamp(28px,4vw,40px)", marginBottom: 14 }}>{a.title}</h1>
      {a.organization && (
        <p className="muted" style={{ marginBottom: 24 }}>
          By{" "}
          <Link to={`/organizations/${a.organization.slug}`} className="link-quiet">
            {a.organization.name}
          </Link>
        </p>
      )}
      {a.coverUrl && <img src={a.coverUrl} alt="" style={{ borderRadius: "var(--radius)", marginBottom: 24 }} />}
      <div className="article-body">{a.content}</div>

      {a.references && a.references.length > 0 && (
        <div className="card info-card" style={{ marginTop: 26 }}>
          <h3>References & sources</h3>
          {a.references.map((r) => (
            <div key={r.url} className="info-row">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} aria-hidden>
                <path d="M13 5h6v6M19 5l-8 8M9 5H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-3" />
              </svg>
              <a href={r.url} target="_blank" rel="noopener noreferrer" className="link-quiet">
                {r.label}
              </a>
            </div>
          ))}
        </div>
      )}

      <div className="notice-box">
        This article is educational content published by an organization. It is not professional medical or legal advice — for a specific
        situation, contact the organization or a qualified professional. In immediate danger, use the{" "}
        <Link to="/emergency" style={{ textDecoration: "underline" }}>
          Emergency page
        </Link>
        .
      </div>

      <hr className="divider" />
      <Link to="/awareness" className="btn btn-ghost btn-sm">
        Back to awareness
      </Link>
    </article>
  );
}
