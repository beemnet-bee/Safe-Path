import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { motion, useReducedMotion } from "framer-motion";
import { useLang } from "../contexts/LanguageContext";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { Hero, AiTeaser } from "../components/home/Hero";
import { OrgCard } from "../components/organizations/OrgCard";
import { AnnouncementCard, EventCard, ArticleCard } from "../components/content/ContentCards";
import { CategoryIcon } from "../components/icons/CategoryIcon";
import { SectionHeading, Spinner } from "../components/common/ui";
import { orgService } from "../services/orgs";
import { contentService } from "../services/content";
import { IconEvents, IconPrivacy, IconVerification, IconSearch } from "../components/icons";

const WHY_ITEMS = [
  {
    title: "One simple place to look",
    body: "Legal aid, healthcare, counseling, protection and more — organized into a few clear sections instead of an endless directory.",
    icon: <IconSearch size={22} />,
  },
  {
    title: "Verification you can check",
    body: "Organizations are reviewed by administrators before they get a Verified badge, and every profile shows its verification date and license reference.",
    icon: <IconVerification size={22} />,
  },
  {
    title: "Browse anonymously",
    body: "No account is needed to search, read or explore. Reviews can be shown anonymously, and your search history stays on your device.",
    icon: <IconPrivacy size={22} />,
  },
  {
    title: "Emergency help is always one tap away",
    body: "Verified national emergency numbers and nearby police station discovery from every page.",
    icon: <IconEvents size={22} />,
  },
];

export default function Home() {
  useDocumentTitle("Find help without knowing where to look");
  const { t } = useLang();
  const reduce = useReducedMotion();
  const [q, setQ] = useState("");

  const featured = useQuery({
    queryKey: ["organizations", "featured"],
    queryFn: () => orgService.list({ verifiedOnly: true, pageSize: 6 }),
  });
  const announcements = useQuery({
    queryKey: ["announcements", "home"],
    queryFn: () => contentService.announcements({ pageSize: 3 }),
  });
  const events = useQuery({
    queryKey: ["events", "home"],
    queryFn: () => contentService.events({ scope: "upcoming", pageSize: 3 }),
  });
  const articles = useQuery({
    queryKey: ["articles", "home"],
    queryFn: () => contentService.articles({ pageSize: 3 }),
  });
  const cats = useQuery({ queryKey: ["categories"], queryFn: () => orgService.categories() });

  return (
    <>
      <Hero searchValue={q} onSearch={setQ} />

      {/* Quick help categories */}
      <section className="section">
        <div className="container">
          <SectionHeading eyebrow="Find help" title={t("section_categories")} lede={t("section_categories_lede")} />
          <div className="grid-4">
            {(cats.data?.categories ?? []).map((c, i) => (
              <motion.div
                key={c.slug}
                initial={reduce ? undefined : { opacity: 0, y: 14 }}
                whileInView={reduce ? undefined : { opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.04 }}
              >
                <Link to={`/find-help?category=${c.slug}`} className="card card-hover cat-card" style={{ height: "100%" }}>
                  <span className="cat-icon">
                    <CategoryIcon icon={c.icon} />
                  </span>
                  <h3>{c.name}</h3>
                  <p>{c.description}</p>
                </Link>
              </motion.div>
            ))}
            {!cats.data && <Spinner block />}
          </div>
          <div style={{ marginTop: 28, maxWidth: 620 }}>
            <AiTeaser />
          </div>
        </div>
      </section>

      {/* Featured organizations */}
      <section className="section">
        <div className="container">
          <SectionHeading
            eyebrow="Directory"
            title={t("section_featured")}
            lede={t("section_featured_lede")}
            action={
              <Link to="/organizations" className="btn btn-ghost btn-sm">
                {t("common_view_all")}
              </Link>
            }
          />
          <div className="grid-3">
            {(featured.data?.organizations ?? []).slice(0, 6).map((org) => (
              <OrgCard key={org.id} org={org} />
            ))}
          </div>
        </div>
      </section>

      {/* Near you */}
      <section className="section">
        <div className="container">
          <SectionHeading eyebrow="Location" title={t("section_near")} lede={t("section_near_lede")} />
          <div className="chip-row">
            {["Addis Ababa", "Oromia", "Amhara", "Sidama", "Tigray", "Dire Dawa"].map((r) => (
              <Link key={r} to={`/organizations?region=${encodeURIComponent(r)}`} className="chip">
                {r}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Announcements */}
      <section className="section">
        <div className="container">
          <SectionHeading
            eyebrow="Updates"
            title={t("section_announcements")}
            lede={t("section_announcements_lede")}
            action={
              <Link to="/updates?tab=announcements" className="btn btn-ghost btn-sm">
                {t("common_view_all")}
              </Link>
            }
          />
          <div className="grid-3">
            {(announcements.data?.announcements ?? []).map((a) => (
              <AnnouncementCard key={a.id} item={a} />
            ))}
          </div>
        </div>
      </section>

      {/* Events */}
      <section className="section">
        <div className="container">
          <SectionHeading
            eyebrow="Calendar"
            title={t("section_events")}
            lede={t("section_events_lede")}
            action={
              <Link to="/updates?tab=events" className="btn btn-ghost btn-sm">
                {t("common_view_all")}
              </Link>
            }
          />
          <div className="grid-3">
            {(events.data?.events ?? []).map((e) => (
              <EventCard key={e.id} event={e} />
            ))}
            {events.data && events.data.events.length === 0 && (
              <p className="muted">No upcoming events right now — check back soon.</p>
            )}
          </div>
        </div>
      </section>

      {/* Awareness */}
      <section className="section">
        <div className="container">
          <SectionHeading
            eyebrow="Learn"
            title={t("section_awareness")}
            lede={t("section_awareness_lede")}
            action={
              <Link to="/awareness" className="btn btn-ghost btn-sm">
                {t("common_view_all")}
              </Link>
            }
          />
          <div className="grid-3">
            {(articles.data?.articles ?? []).map((a) => (
              <ArticleCard key={a.id} article={a} />
            ))}
          </div>
        </div>
      </section>

      {/* Why SafePath */}
      <section className="section">
        <div className="container">
          <SectionHeading eyebrow="Our promise" title={t("section_why")} />
          <div className="grid-2">
            {WHY_ITEMS.map((w) => (
              <div key={w.title} className="card" style={{ padding: 26 }}>
                <span className="cat-icon" style={{ marginBottom: 14 }}>
                  {w.icon}
                </span>
                <h3 style={{ fontSize: 17, marginBottom: 8 }}>{w.title}</h3>
                <p className="muted" style={{ fontSize: 14.5 }}>
                  {w.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Privacy & trust */}
      <section className="section">
        <div className="container">
          <div className="card" style={{ padding: "34px 36px", display: "flex", gap: 28, alignItems: "center", flexWrap: "wrap", background: "var(--soft-green)", border: 0 }}>
            <div style={{ flex: 1, minWidth: 260 }}>
              <span className="eyebrow">Trust</span>
              <h2 style={{ margin: "10px 0 12px" }}>{t("section_privacy")}</h2>
              <p className="muted" style={{ maxWidth: 560 }}>
                SafePath never requires registration to browse. Anonymous reviews still pass moderation. Private
                license documents are never published. Emergency numbers carry their verification source and a
                last-checked date — so you always know what has been confirmed.
              </p>
              <Link to="/privacy" className="btn btn-soft btn-sm" style={{ marginTop: 16 }}>
                Read our privacy approach
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
