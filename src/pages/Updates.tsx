import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { contentService } from "../services/content";
import { AnnouncementCard, EventCard, PostCard, ArticleCard } from "../components/content/ContentCards";
import { EmptyState, Pagination, Spinner } from "../components/common/ui";

const TABS = [
  ["all", "All updates"],
  ["announcements", "Announcements"],
  ["events", "Events"],
  ["posts", "Posts"],
  ["awareness", "Awareness"],
] as const;

/** Journey B — discover information: posts, announcements, events, awareness. */
export default function Updates() {
  useDocumentTitle("Updates & Events");
  const [params, setParams] = useSearchParams();
  const tab = (params.get("tab") ?? "all") as (typeof TABS)[number][0];
  const [page, setPage] = useState(1);

  const ann = useQuery({
    queryKey: ["announcements", "updates", tab, page],
    queryFn: () => contentService.announcements({ page, pageSize: 9 }),
    enabled: tab === "all" || tab === "announcements",
    placeholderData: keepPreviousData,
  });
  const ev = useQuery({
    queryKey: ["events", "updates", tab, page],
    queryFn: () => contentService.events({ scope: "upcoming", page, pageSize: 9 }),
    enabled: tab === "all" || tab === "events",
    placeholderData: keepPreviousData,
  });
  const posts = useQuery({
    queryKey: ["posts", "updates", tab, page],
    queryFn: () => contentService.posts({ page, pageSize: 9 }),
    enabled: tab === "all" || tab === "posts",
    placeholderData: keepPreviousData,
  });
  const arts = useQuery({
    queryKey: ["articles", "updates", tab, page],
    queryFn: () => contentService.articles({ page, pageSize: 9 }),
    enabled: tab === "all" || tab === "awareness",
    placeholderData: keepPreviousData,
  });

  const setTab = (t: string) => {
    const next = new URLSearchParams(params);
    next.set("tab", t);
    setParams(next, { replace: true });
    setPage(1);
  };

  const loading =
    (tab === "all" || tab === "announcements") && ann.isLoading ||
    (tab === "all" || tab === "events") && ev.isLoading ||
    (tab === "all" || tab === "posts") && posts.isLoading ||
    (tab === "all" || tab === "awareness") && arts.isLoading;

  const totals = (ann.data?.pagination.total ?? 0) + (ev.data?.pagination.total ?? 0) + (posts.data?.pagination.total ?? 0) + (arts.data?.pagination.total ?? 0);

  return (
    <>
      <div className="container page-title-block">
        <span className="eyebrow">Discover</span>
        <h1>Updates & Events</h1>
        <p className="lede">
          Announcements, upcoming events, organization posts and awareness articles — all published by verified organizations.
        </p>
      </div>

      <section className="section" style={{ paddingTop: 24 }}>
        <div className="container">
          <div className="tabs" role="tablist">
            {TABS.map(([key, label]) => (
              <button key={key} role="tab" aria-selected={tab === key} className={tab === key ? "tab active" : "tab"} onClick={() => setTab(key)}>
                {label}
              </button>
            ))}
          </div>

          <div style={{ marginTop: 30 }}>
            {loading && <Spinner block />}

            {tab === "all" && (
              <>
                <h2 style={{ fontSize: 21, margin: "6px 0 16px" }}>Announcements</h2>
                <div className="grid-3">
                  {(ann.data?.announcements ?? []).slice(0, 3).map((a) => (
                    <AnnouncementCard key={a.id} item={a} />
                  ))}
                </div>
                <h2 style={{ fontSize: 21, margin: "34px 0 16px" }}>Upcoming events</h2>
                <div className="grid-3">
                  {(ev.data?.events ?? []).slice(0, 3).map((e) => (
                    <EventCard key={e.id} event={e} />
                  ))}
                </div>
                <h2 style={{ fontSize: 21, margin: "34px 0 16px" }}>Posts</h2>
                <div className="grid-3">
                  {(posts.data?.posts ?? []).slice(0, 3).map((p) => (
                    <PostCard key={p.id} post={p} />
                  ))}
                </div>
                <h2 style={{ fontSize: 21, margin: "34px 0 16px" }}>Awareness</h2>
                <div className="grid-3">
                  {(arts.data?.articles ?? []).slice(0, 3).map((a) => (
                    <ArticleCard key={a.id} article={a} />
                  ))}
                </div>
                {totals === 0 && !loading && <EmptyState title="Nothing published yet" note="Updates from organizations will appear here." />}
              </>
            )}

            {tab === "announcements" && (
              <>
                <div className="grid-3">
                  {(ann.data?.announcements ?? []).map((a) => (
                    <AnnouncementCard key={a.id} item={a} />
                  ))}
                </div>
                {ann.data && <Pagination page={ann.data.pagination.page} totalPages={Math.ceil(ann.data.pagination.total / 9)} onChange={setPage} />}
              </>
            )}

            {tab === "events" && (
              <>
                <div className="grid-3">
                  {(ev.data?.events ?? []).map((e) => (
                    <EventCard key={e.id} event={e} />
                  ))}
                </div>
                {ev.data && <Pagination page={ev.data.pagination.page} totalPages={Math.ceil(ev.data.pagination.total / 9)} onChange={setPage} />}
              </>
            )}

            {tab === "posts" && (
              <>
                <div className="grid-3">
                  {(posts.data?.posts ?? []).map((p) => (
                    <PostCard key={p.id} post={p} />
                  ))}
                </div>
                {posts.data && <Pagination page={posts.data.pagination.page} totalPages={Math.ceil(posts.data.pagination.total / 9)} onChange={setPage} />}
              </>
            )}

            {tab === "awareness" && (
              <>
                <div className="grid-3">
                  {(arts.data?.articles ?? []).map((a) => (
                    <ArticleCard key={a.id} article={a} />
                  ))}
                </div>
                {arts.data && <Pagination page={arts.data.pagination.page} totalPages={Math.ceil(arts.data.pagination.total / 9)} onChange={setPage} />}
              </>
            )}
          </div>
        </div>
      </section>

      <div className="container" style={{ paddingBottom: 48 }}>
        <Link to="/awareness" className="btn btn-ghost">
          Browse the full awareness library
        </Link>
      </div>
    </>
  );
}
