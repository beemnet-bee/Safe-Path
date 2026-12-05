import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { contentService } from "../services/content";
import { Spinner, EmptyState, Button } from "../components/common/ui";
import { formatDate } from "../utils/format";

function youtubeEmbed(url: string): string | null {
  const m = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([\w-]{6,})/);
  return m ? `https://www.youtube.com/embed/${m[1]}` : null;
}

/** Public event page — details + recordings when available. */
export default function EventDetail() {
  const { id = "" } = useParams();
  const q = useQuery({ queryKey: ["event", id], queryFn: () => contentService.event(id), retry: false });
  const e = q.data?.event;
  useDocumentTitle(e?.title ?? "Event");

  if (q.isLoading) return <Spinner block />;
  if (q.isError || !e) {
    return (
      <div className="container section">
        <EmptyState title="Event not found" action={<Link to="/updates?tab=events" className="btn btn-primary">Back to events</Link>} />
      </div>
    );
  }

  return (
    <article className="container section" style={{ maxWidth: 860 }}>
      {e.coverUrl && <img src={e.coverUrl} alt="" style={{ borderRadius: "var(--radius-lg)", marginBottom: 24 }} />}
      <div className="cc-meta" style={{ marginBottom: 12 }}>
        <span className="badge">{e.mode === "online" ? "Online event" : "In person"}</span>
        <span className="badge badge-neutral">{e.status}</span>
        <span>{formatDate(e.eventDate)}</span>
        {e.startTime && (
          <span>
            {e.startTime}
            {e.endTime ? `–${e.endTime}` : ""}
          </span>
        )}
      </div>
      <h1 style={{ fontSize: "clamp(26px,4vw,38px)", marginBottom: 12 }}>{e.title}</h1>
      {e.organization && (
        <p className="muted" style={{ marginBottom: 20 }}>
          Organized by{" "}
          <Link to={`/organizations/${e.organization.slug}`} className="link-quiet">
            {e.organization.name}
          </Link>
        </p>
      )}

      <div className="card info-card" style={{ marginBottom: 24 }}>
        {e.venue && (
          <div className="info-row">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} aria-hidden>
              <path d="M12 21s6.5-6 6.5-11a6.5 6.5 0 0 0-13 0C5.5 15 12 21 12 21Z" />
            </svg>
            <span>
              {e.venue}
              {e.city ? `, ${e.city}` : ""}
              {e.region ? `, ${e.region}` : ""}
            </span>
          </div>
        )}
        {e.mode === "online" && (
          <div className="info-row">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} aria-hidden>
              <rect x="3.5" y="6" width="17" height="12" rx="2" />
              <path d="m10 9.5 5 2.5-5 2.5Z" />
            </svg>
            <span>Online — the join link is shared by the organization after registration.</span>
          </div>
        )}
        {e.registrationUrl && (
          <div className="info-row">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} aria-hidden>
              <path d="M13 5h6v6M19 5l-8 8M9 5H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-3" />
            </svg>
            <a href={e.registrationUrl} target="_blank" rel="noopener noreferrer" className="link-quiet">
              Register for this event
            </a>
          </div>
        )}
      </div>

      <div className="article-body" style={{ marginBottom: 28 }}>
        {e.description}
      </div>

      {/* Recordings */}
      {(e.media?.length ?? 0) > 0 && (
        <section>
          <h2 style={{ fontSize: 22, marginBottom: 16 }}>Recordings</h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            {e.media!.map((m) => {
              const embed = m.kind === "link" ? youtubeEmbed(m.url) : null;
              return (
                <div key={m.id} className="card" style={{ overflow: "hidden" }}>
                  {embed ? (
                    <div style={{ aspectRatio: "16/9" }}>
                      <iframe
                        src={embed}
                        title={m.title ?? "Event recording"}
                        style={{ width: "100%", height: "100%", border: 0 }}
                        allow="accelerometer; encrypted-media; picture-in-picture"
                        allowFullScreen
                      />
                    </div>
                  ) : (
                    <div style={{ padding: 18 }}>
                      <Button variant="ghost" onClick={() => window.open(m.url, "_blank", "noopener")}>
                        Open recording ↗
                      </Button>
                    </div>
                  )}
                  <div style={{ padding: 16 }}>
                    {m.title && <b style={{ fontFamily: "var(--font-heading)" }}>{m.title}</b>}
                    {m.description && <p className="muted small">{m.description}</p>}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <hr className="divider" />
      <Link to="/updates?tab=events" className="btn btn-ghost btn-sm">
        Back to events
      </Link>
    </article>
  );
}
