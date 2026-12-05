import { Link } from "react-router-dom";
import type { OrgCard as OrgCardType } from "../../services/orgs";
import { Avatar, VerifiedBadge } from "../common/ui";
import { RatingStars } from "../common/rating";
import { IconLocation } from "../icons";
import { truncate } from "../../utils/format";

const CATEGORY_LABELS: Record<string, string> = {
  legal: "Legal assistance",
  healthcare: "Healthcare",
  counseling: "Counseling",
  protection: "Protection",
  education: "Education",
  economic: "Economic empowerment",
  emergency: "Emergency support",
  family: "Family & child",
};

export function OrgCard({ org }: { org: OrgCardType }) {
  return (
    <article className="card card-hover org-card">
      <div className="org-card-head">
        <Avatar name={org.name} src={org.logoUrl} />
        <div style={{ minWidth: 0 }}>
          <h3 style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{org.name}</h3>
          <div className="org-meta">
            <span>{CATEGORY_LABELS[org.categorySlug] ?? org.categorySlug}</span>
            <span>·</span>
            <span>
              <IconLocation size={13} style={{ verticalAlign: "-2px" }} /> {org.city}
            </span>
          </div>
        </div>
      </div>

      <p className="org-desc">{truncate(org.description.replace(/\[.*?\]/g, "").trim(), 130)}</p>

      {org.services.length > 0 && (
        <div className="org-tags">
          {org.services.slice(0, 3).map((s) => (
            <span key={s.slug} className="org-tag">
              {s.name}
            </span>
          ))}
          {org.services.length > 3 && <span className="org-tag">+{org.services.length - 3}</span>}
        </div>
      )}

      <div className="org-card-foot">
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {org.isVerified ? <VerifiedBadge /> : <span className="badge badge-neutral">Under review</span>}
          {org.reviewCount > 0 && (
            <span className="muted small" style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>
              <RatingStars value={org.ratingAvg} size={13} /> {org.ratingAvg}
            </span>
          )}
        </div>
        <Link to={`/organizations/${org.slug}`} className="btn btn-soft btn-sm">
          View profile
        </Link>
      </div>
    </article>
  );
}
