import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { contentService, type PostItem } from "../services/content";
import { Spinner, EmptyState } from "../components/common/ui";
import { formatDate } from "../utils/format";

export function PostDetail() {
  const { id = "" } = useParams();
  const q = useQuery({ queryKey: ["post", id], queryFn: () => contentService.post(id), retry: false });
  const post = q.data?.post as (PostItem & { organization?: { name: string; slug: string; verified: boolean } }) | undefined;
  useDocumentTitle(post?.title ?? "Post");

  if (q.isLoading) return <Spinner block />;
  if (q.isError || !post) {
    return (
      <div className="container section">
        <EmptyState title="Post not found" note="It may have been removed or is not published yet." action={<Link to="/updates" className="btn btn-primary">Back to updates</Link>} />
      </div>
    );
  }
  return (
    <article className="container section" style={{ maxWidth: 820 }}>
      <div className="cc-meta" style={{ marginBottom: 14 }}>
        <span className="badge">{post.category ?? "Update"}</span>
        <span>{formatDate(post.publishedAt ?? post.createdAt)}</span>
      </div>
      <h1 style={{ fontSize: "clamp(28px,4vw,40px)", marginBottom: 12 }}>{post.title}</h1>
      {post.organization && (
        <p className="muted" style={{ marginBottom: 24 }}>
          By{" "}
          <Link to={`/organizations/${post.organization.slug}`} className="link-quiet">
            {post.organization.name}
          </Link>
        </p>
      )}
      {post.coverUrl && <img src={post.coverUrl} alt="" style={{ borderRadius: "var(--radius)", marginBottom: 24 }} />}
      <div className="article-body">{post.content}</div>
      <hr className="divider" />
      <Link to="/updates" className="btn btn-ghost btn-sm">
        Back to updates
      </Link>
    </article>
  );
}

export function AnnouncementDetail() {
  const { id = "" } = useParams();
  const q = useQuery({ queryKey: ["announcement", id], queryFn: () => contentService.announcement(id), retry: false });
  const a = q.data?.announcement;
  useDocumentTitle(a?.title ?? "Announcement");

  if (q.isLoading) return <Spinner block />;
  if (q.isError || !a) {
    return (
      <div className="container section">
        <EmptyState title="Announcement not found" action={<Link to="/updates" className="btn btn-primary">Back to updates</Link>} />
      </div>
    );
  }
  return (
    <article className="container section" style={{ maxWidth: 820 }}>
      <div className="cc-meta" style={{ marginBottom: 14 }}>
        <span className="badge">Announcement</span>
        {a.priority !== "normal" && <span className={`badge ${a.priority === "critical" ? "badge-critical" : "badge-high"}`}>{a.priority}</span>}
        <span>Published {formatDate(a.publishedAt ?? a.createdAt)}</span>
        {a.expiresAt && <span>· valid until {formatDate(a.expiresAt)}</span>}
      </div>
      <h1 style={{ fontSize: "clamp(26px,4vw,38px)", marginBottom: 12 }}>{a.title}</h1>
      {a.organization && (
        <p className="muted" style={{ marginBottom: 24 }}>
          By{" "}
          <Link to={`/organizations/${a.organization.slug}`} className="link-quiet">
            {a.organization.name}
          </Link>
        </p>
      )}
      {a.imageUrl && <img src={a.imageUrl} alt="" style={{ borderRadius: "var(--radius)", marginBottom: 24 }} />}
      <div className="article-body">{a.description}</div>
      <hr className="divider" />
      <Link to="/updates?tab=announcements" className="btn btn-ghost btn-sm">
        Back to announcements
      </Link>
    </article>
  );
}
