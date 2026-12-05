import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { orgService, type OrgProfile as OrgProfileType } from "../services/orgs";
import { contentService } from "../services/content";
import { reviewService, type ReviewItem } from "../services/reviews";
import { Avatar, Badge, Button, EmptyState, Spinner, StatusBadge, VerifiedBadge } from "../components/common/ui";
import { Modal } from "../components/common/overlay";
import { RatingStars } from "../components/common/rating";
import { ReviewForm, ReportDialog } from "../components/organizations/ReviewForm";
import { PostCard, AnnouncementCard, EventCard, ArticleCard } from "../components/content/ContentCards";
import { AiAssistant } from "../components/organizations/AiAssistant";
import { IconAi, IconLocation, IconLegal, IconVerification, IconPrivacy } from "../components/icons";
import { formatDate } from "../utils/format";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const TABS = [
  ["overview", "Overview"],
  ["about", "About"],
  ["services", "Services"],
  ["posts", "Posts & Updates"],
  ["events", "Events"],
  ["reviews", "Reviews"],
] as const;

export default function OrganizationProfile() {
  const { slug = "" } = useParams();
  const [params, setParams] = useSearchParams();
  const tab = (params.get("tab") ?? "overview") as (typeof TABS)[number][0];
  const [aiOpen, setAiOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [reportId, setReportId] = useState<string | null>(null);

  const orgQ = useQuery({
    queryKey: ["organization", slug],
    queryFn: () => orgService.bySlug(slug),
    retry: false,
  });
  const org: OrgProfileType | undefined = orgQ.data?.organization;
  useDocumentTitle(org ? org.name : "Organization");

  const reviewsQ = useQuery({
    queryKey: ["reviews", slug, tab],
    queryFn: () => reviewService.byOrg(slug),
    enabled: tab === "reviews",
    placeholderData: keepPreviousData,
  });
  const postsQ = useQuery({
    queryKey: ["org-posts", slug],
    queryFn: () => contentService.posts({ org: slug, pageSize: 6 }),
    enabled: tab === "posts",
    placeholderData: keepPreviousData,
  });
  const annQ = useQuery({
    queryKey: ["org-announcements", slug],
    queryFn: () => contentService.announcements({ org: slug, pageSize: 6 }),
    enabled: tab === "posts",
    placeholderData: keepPreviousData,
  });
  const articlesQ = useQuery({
    queryKey: ["org-articles", slug],
    queryFn: () => contentService.articles({ org: slug, pageSize: 6 }),
    enabled: tab === "posts",
    placeholderData: keepPreviousData,
  });
  const eventsQ = useQuery({
    queryKey: ["org-events", slug],
    queryFn: () => contentService.events({ org: slug, pageSize: 9 }),
    enabled: tab === "events",
    placeholderData: keepPreviousData,
  });

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [tab]);

  if (orgQ.isLoading) return <Spinner block />;
  if (orgQ.isError || !org) {
    return (
      <div className="container section">
        <EmptyState
          title="Organization not found"
          note="This profile does not exist or is not publicly visible yet. Organizations appear here once administrators approve their verification."
          action={
            <Link to="/organizations" className="btn btn-primary">
              Back to directory
            </Link>
          }
        />
      </div>
    );
  }

  const setTab = (t: string) => {
    const next = new URLSearchParams(params);
    next.set("tab", t);
    setParams(next, { replace: true });
  };

  return (
    <>
      <section className="section" style={{ paddingTop: 40 }}>
        <div className="container">
          {/* hero */}
          <div className="org-hero">
            {org.coverUrl && <img className="org-hero-cover" src={org.coverUrl} alt="" />}
            <div className="org-hero-inner">
              <Avatar name={org.name} src={org.logoUrl} lg />
              <div style={{ flex: 1, minWidth: 240 }}>
                <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
                  <h1>{org.name}</h1>
                  {org.isVerified && <VerifiedBadge />}
                </div>
                <div className="org-hero-meta">
                  <span className="org-tag">{org.categorySlug}</span>
                  <span>
                    <IconLocation size={14} style={{ verticalAlign: "-2px" }} /> {org.city}, {org.region}
                  </span>
                  {org.reviewCount > 0 && (
                    <span style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>
                      <RatingStars value={org.ratingAvg} size={14} /> {org.ratingAvg} ({org.reviewCount})
                    </span>
                  )}
                  {org.license?.verifiedAt && <span>Verified {formatDate(org.verifiedAt)}</span>}
                </div>
                <p className="muted" style={{ marginTop: 12, maxWidth: 640 }}>
                  {org.description.split("\n")[0]}
                </p>
              </div>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <Button onClick={() => setReviewOpen(true)} variant="soft">
                  Write a review
                </Button>
                <Button onClick={() => setAiOpen((v) => !v)} variant="ghost">
                  <IconAi size={16} /> Ask AI
                </Button>
              </div>
            </div>
          </div>

          {/* tabs */}
          <div className="tabs" role="tablist">
            {TABS.map(([key, label]) => (
              <button key={key} role="tab" aria-selected={tab === key} className={tab === key ? "tab active" : "tab"} onClick={() => setTab(key)}>
                {label}
              </button>
            ))}
          </div>

          <div className="profile-layout" style={{ marginTop: 30 }}>
            <div>
              {tab === "overview" && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                  <div className="card info-card" style={{ marginBottom: 20 }}>
                    <h3>What they do</h3>
                    <p className="muted" style={{ whiteSpace: "pre-line" }}>
                      {org.description}
                    </p>
                  </div>
                  {org.mission && (
                    <div className="about-section">
                      <h3>Mission</h3>
                      <p>{org.mission}</p>
                    </div>
                  )}
                  {org.services.length > 0 && (
                    <div className="about-section">
                      <h3>Main services</h3>
                      <div className="org-tags">
                        {org.services.map((s) => (
                          <span key={s.slug} className="org-tag">
                            {s.name}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  <div className="stat-grid">
                    <div className="stat-box">
                      <b>{org.stats.publishedPosts}</b>
                      <span>Published posts</span>
                    </div>
                    <div className="stat-box">
                      <b>{org.stats.upcomingEvents}</b>
                      <span>Upcoming events</span>
                    </div>
                    <div className="stat-box">
                      <b>{org.stats.announcements}</b>
                      <span>Announcements</span>
                    </div>
                  </div>
                </motion.div>
              )}

              {tab === "about" && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                  {[
                    ["Background & history", org.history],
                    ["Mission", org.mission],
                    ["Vision", org.vision],
                    ["Objectives", org.objectives],
                    ["Activities", org.activities],
                    ["Target communities", org.targetCommunities],
                    ["Areas of operation", org.areasOfOperation],
                    ["Leadership", org.leadership],
                  ]
                    .filter(([, v]) => v)
                    .map(([label, value]) => (
                      <div key={label} className="about-section">
                        <h3>{label}</h3>
                        <p>{value}</p>
                      </div>
                    ))}
                  {org.socialLinks.length > 0 && (
                    <div className="about-section">
                      <h3>Official links</h3>
                      <div className="org-tags">
                        {org.socialLinks.map((l) => (
                          <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer" className="org-tag">
                            {l.platform}
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </motion.div>
              )}

              {tab === "services" && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="card info-card">
                  <h3>Services offered</h3>
                  {org.services.length === 0 && <p className="muted">The organization has not listed detailed services yet.</p>}
                  {org.services.map((s) => (
                    <div key={s.slug} className="info-row">
                      <IconLegal size={16} />
                      <span>{s.name}</span>
                    </div>
                  ))}
                  {org.activities && (
                    <>
                      <hr className="divider" />
                      <h3>How they work</h3>
                      <p className="muted" style={{ whiteSpace: "pre-line" }}>
                        {org.activities}
                      </p>
                    </>
                  )}
                </motion.div>
              )}

              {tab === "posts" && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                  {(annQ.data?.announcements.length ?? 0) > 0 && (
                    <>
                      <h3 style={{ fontSize: 19, margin: "4px 0 16px" }}>Announcements</h3>
                      <div className="grid-2" style={{ marginBottom: 30 }}>
                        {annQ.data?.announcements.slice(0, 4).map((a) => (
                          <AnnouncementCard key={a.id} item={a} showOrg={false} />
                        ))}
                      </div>
                    </>
                  )}
                  <h3 style={{ fontSize: 19, margin: "4px 0 16px" }}>Posts</h3>
                  <div className="grid-2">
                    {(postsQ.data?.posts ?? []).map((p) => (
                      <PostCard key={p.id} post={p} showOrg={false} />
                    ))}
                  </div>
                  {(postsQ.data?.posts.length ?? 0) === 0 && <EmptyState title="No posts published yet" />}
                  {(articlesQ.data?.articles.length ?? 0) > 0 && (
                    <>
                      <h3 style={{ fontSize: 19, margin: "30px 0 16px" }}>Awareness articles</h3>
                      <div className="grid-2">
                        {articlesQ.data?.articles.map((a) => (
                          <ArticleCard key={a.id} article={a} />
                        ))}
                      </div>
                    </>
                  )}
                </motion.div>
              )}

              {tab === "events" && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                  <div className="grid-2">
                    {(eventsQ.data?.events ?? []).map((e) => (
                      <EventCard key={e.id} event={e} showOrg={false} />
                    ))}
                  </div>
                  {(eventsQ.data?.events.length ?? 0) === 0 && <EmptyState title="No events yet" note="Upcoming and past events will appear here." />}
                </motion.div>
              )}

              {tab === "reviews" && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                  <p className="muted small" style={{ marginBottom: 18, display: "flex", gap: 8, alignItems: "center" }}>
                    <IconPrivacy size={15} /> Opinions are moderated and are not official verification of this organization's license or quality.
                  </p>
                  <div style={{ display: "flex", gap: 16, alignItems: "center", marginBottom: 20, flexWrap: "wrap" }}>
                    <RatingStars value={reviewsQ.data?.summary.average ?? null} size={20} />
                    <b style={{ fontFamily: "var(--font-heading)" }}>{reviewsQ.data?.summary.average ?? "—"}</b>
                    <span className="muted small">{reviewsQ.data?.summary.total ?? 0} published opinion(s)</span>
                    <Button variant="soft" size="sm" onClick={() => setReviewOpen(true)}>
                      Write a review
                    </Button>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                    {(reviewsQ.data?.reviews ?? []).map((r) => (
                      <ReviewCard key={r.id} review={r} onReport={() => setReportId(r.id)} />
                    ))}
                    {reviewsQ.data && reviewsQ.data.reviews.length === 0 && (
                      <EmptyState title="No opinions yet" note="Be the first to share your experience — submissions are moderated." />
                    )}
                  </div>
                </motion.div>
              )}
            </div>

            {/* sidebar */}
            <aside className="profile-side">
              <div className="card info-card">
                <h3>Contact</h3>
                {org.phone && (
                  <div className="info-row">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} aria-hidden>
                      <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z" />
                    </svg>
                    <a href={`tel:${org.phone.replace(/\s/g, "")}`} className="link-quiet">
                      {org.phone}
                    </a>
                  </div>
                )}
                <div className="info-row">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} aria-hidden>
                    <rect x="3.5" y="5.5" width="17" height="13" rx="2" />
                    <path d="m4.5 7 7.5 6 7.5-6" />
                  </svg>
                  <a href={`mailto:${org.email}`} className="link-quiet" style={{ wordBreak: "break-all" }}>
                    {org.email}
                  </a>
                </div>
                {org.address && (
                  <div className="info-row">
                    <IconLocation size={16} />
                    <span className="info-val">{org.address}</span>
                  </div>
                )}
                {org.website && (
                  <div className="info-row">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} aria-hidden>
                      <circle cx="12" cy="12" r="8.5" />
                      <path d="M3.5 12h17M12 3.5c2.5 2.5 2.5 14.5 0 17M12 3.5c-2.5 2.5-2.5 14.5 0 17" />
                    </svg>
                    <a href={org.website} target="_blank" rel="noopener noreferrer" className="link-quiet">
                      Official website
                    </a>
                  </div>
                )}
                <hr className="divider" />
                <h3>Operating hours</h3>
                {org.operatingHours.map((h) => (
                  <div key={h.dayOfWeek} className="info-row" style={{ justifyContent: "space-between" }}>
                    <span>{DAYS[h.dayOfWeek]}</span>
                    <span className="info-val">
                      {h.isClosed ? "Closed" : `${h.opensAt}–${h.closesAt}`}
                    </span>
                  </div>
                ))}
              </div>

              <div className="card info-card">
                <h3>Verification</h3>
                <div className="info-row">
                  <IconVerification size={16} />
                  <span>{org.isVerified ? "Verified organization" : `Status: ${org.status.replace(/_/g, " ")}`}</span>
                </div>
                {org.license && (
                  <>
                    <div className="info-row">
                      <span className="info-val">License reference</span>
                      <Badge className="badge-neutral">{org.license.referenceCode}</Badge>
                    </div>
                    {org.license.verifiedAt && (
                      <div className="info-row">
                        <span className="info-val">Verification date</span>
                        <span>{formatDate(org.verifiedAt)}</span>
                      </div>
                    )}
                    {org.license.publiclyDisplayable && org.license.documentUrl && (
                      <div className="info-row">
                        <span className="info-val">Redacted license document</span>
                        <a href={org.license.documentUrl} target="_blank" rel="noopener noreferrer" className="link-quiet">
                          View certificate
                        </a>
                      </div>
                    )}
                  </>
                )}
                <p className="muted small" style={{ marginTop: 8 }}>
                  Verification is performed by SafePath administrators. Original license documents stay private.
                </p>
              </div>

              <div className="card info-card">
                <h3>Activity summary</h3>
                <div className="info-row" style={{ justifyContent: "space-between" }}>
                  <span className="info-val">Posts</span>
                  <span>{org.stats.publishedPosts}</span>
                </div>
                <div className="info-row" style={{ justifyContent: "space-between" }}>
                  <span className="info-val">Announcements</span>
                  <span>{org.stats.announcements}</span>
                </div>
                <div className="info-row" style={{ justifyContent: "space-between" }}>
                  <span className="info-val">Events completed</span>
                  <span>{org.stats.completedEvents}</span>
                </div>
                <div className="info-row" style={{ justifyContent: "space-between" }}>
                  <span className="info-val">Review responses</span>
                  <span>{org.stats.reviewResponses}</span>
                </div>
                <p className="muted small" style={{ marginTop: 8 }}>
                  Facts only — SafePath does not publish a fabricated trust score.
                </p>
              </div>
            </aside>
          </div>
        </div>
      </section>

      <Modal open={reviewOpen} onClose={() => setReviewOpen(false)} title={`Your opinion — ${org.name}`}>
        <ReviewForm orgSlug={slug} onDone={() => setReviewOpen(false)} />
      </Modal>

      <Modal open={reportId !== null} onClose={() => setReportId(null)} title="Report this opinion">
        {reportId && <ReportDialog reviewId={reportId} onDone={() => setReportId(null)} />}
      </Modal>

      {aiOpen && <AiAssistant orgSlug={slug} onClose={() => setAiOpen(false)} />}
    </>
  );
}

function ReviewCard({ review, onReport }: { review: ReviewItem; onReport: () => void }) {
  return (
    <article className="card review-card">
      <div className="review-head">
        <div>
          <span className="who">{review.isAnonymous ? "Anonymous" : review.displayName || "Guest"}</span>
          <span className="muted small" style={{ marginLeft: 10 }}>
            {formatDate(review.createdAt)}
          </span>
        </div>
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <RatingStars value={review.rating} size={14} />
          <button className="btn btn-ghost btn-sm" onClick={onReport} aria-label="Report review">
            Report
          </button>
        </div>
      </div>
      <p style={{ fontSize: 14.5 }}>{review.content}</p>
      {review.responses?.map((r) => (
        <div key={r.id} className="review-response">
          <div className="rr-head">Response from the organization · {formatDate(r.createdAt)}</div>
          {r.responseText}
        </div>
      ))}
    </article>
  );
}
