import { Link } from "react-router-dom";
import type { PostItem, AnnouncementItem, EventItem, ArticleItem } from "../../services/content";
import { StatusBadge } from "../common/ui";
import { IconAnnouncements, IconEvents } from "../icons";
import { formatDate, truncate } from "../../utils/format";

export function PostCard({ post, showOrg = true }: { post: PostItem; showOrg?: boolean }) {
  return (
    <article className="card card-hover content-card">
      <div className="cc-cover">
        {post.coverUrl && <img src={post.coverUrl} alt="" loading="lazy" />}
      </div>
      <div className="cc-body">
        <div className="cc-meta">
          <span className="badge">{post.category ?? "Update"}</span>
          <span>{formatDate(post.publishedAt ?? post.createdAt)}</span>
        </div>
        <h3>{post.title}</h3>
        <p className="cc-text">{post.summary ?? truncate(post.content, 150)}</p>
        {showOrg && post.organization && (
          <Link to={`/organizations/${post.organization.slug}`} className="muted small link-quiet">
            {post.organization.name}
          </Link>
        )}
        <div className="cc-foot">
          <span className="muted small">{formatDate(post.publishedAt ?? post.createdAt)}</span>
          <Link to={`/posts/${post.id}`} className="btn btn-ghost btn-sm">
            Read
          </Link>
        </div>
      </div>
    </article>
  );
}

export function AnnouncementCard({ item, showOrg = true }: { item: AnnouncementItem; showOrg?: boolean }) {
  return (
    <article className="card card-hover content-card">
      <div className="cc-body">
        <div className="cc-meta">
          <IconAnnouncements size={15} />
          <span>Announcement</span>
          {item.priority !== "normal" && <StatusBadge status={item.priority} />}
          <span>·</span>
          <span>{formatDate(item.publishedAt ?? item.createdAt)}</span>
        </div>
        <h3>{item.title}</h3>
        <p className="cc-text">{truncate(item.description, 170)}</p>
        {showOrg && item.organization && (
          <Link to={`/organizations/${item.organization.slug}`} className="muted small link-quiet">
            {item.organization.name}
          </Link>
        )}
        <div className="cc-foot">
          {item.expiresAt && <span className="muted small">Until {formatDate(item.expiresAt)}</span>}
          <Link to={`/announcements/${item.id}`} className="btn btn-ghost btn-sm">
            Details
          </Link>
        </div>
      </div>
    </article>
  );
}

export function EventCard({ event, showOrg = true }: { event: EventItem; showOrg?: boolean }) {
  const upcoming = new Date(`${event.eventDate}T23:59:59`) >= new Date();
  return (
    <article className="card card-hover content-card">
      <div className="cc-cover">
        {event.coverUrl && <img src={event.coverUrl} alt="" loading="lazy" />}
        <span style={{ position: "absolute", top: 12, left: 12 }} className="badge badge-neutral">
          {event.mode === "online" ? "Online" : "In person"}
        </span>
      </div>
      <div className="cc-body">
        <div className="cc-meta">
          <IconEvents size={15} />
          <span>{formatDate(event.eventDate)}</span>
          {event.startTime && <span>· {event.startTime}</span>}
          <StatusBadge status={event.status} />
        </div>
        <h3>{event.title}</h3>
        <p className="cc-text">{truncate(event.description, 150)}</p>
        {showOrg && event.organization && (
          <Link to={`/organizations/${event.organization.slug}`} className="muted small link-quiet">
            {event.organization.name}
          </Link>
        )}
        <div className="cc-foot">
          <span className="muted small">
            {event.city ?? "—"} · {upcoming ? "Upcoming" : "Past"}
          </span>
          <Link to={`/events/${event.id}`} className="btn btn-ghost btn-sm">
            Details
          </Link>
        </div>
      </div>
    </article>
  );
}

export function ArticleCard({ article }: { article: ArticleItem }) {
  return (
    <article className="card card-hover content-card">
      <div className="cc-body">
        <div className="cc-meta">
          <span className="badge">{article.category}</span>
          {article.language === "am" && <span className="badge badge-info">አማርኛ</span>}
          <span>·</span>
          <span>{formatDate(article.publishedAt ?? article.createdAt)}</span>
        </div>
        <h3>{article.title}</h3>
        <p className="cc-text">{truncate(article.content.replace(/\[.*?\]/g, ""), 150)}</p>
        {article.organization && (
          <Link to={`/organizations/${article.organization.slug}`} className="muted small link-quiet">
            {article.organization.name}
          </Link>
        )}
        <div className="cc-foot">
          <span className="muted small">{article.language === "am" ? "በአማርኛ" : "English"}</span>
          <Link to={`/awareness/${article.slug}`} className="btn btn-ghost btn-sm">
            Read article
          </Link>
        </div>
      </div>
    </article>
  );
}
