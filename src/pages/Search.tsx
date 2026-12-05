import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { useDebounced } from "../hooks/useDebounced";
import { searchService } from "../services/ai";
import { addSearchHistory, clearSearchHistory, getSearchHistory, removeSearchHistory, type SearchHistoryEntry } from "../hooks/useSearchHistory";
import { Button, EmptyState, Input, Spinner } from "../components/common/ui";
import { IconSearch } from "../components/icons";
import { OrgCard } from "../components/organizations/OrgCard";
import { orgService, type OrgCard as OrgCardType } from "../services/orgs";

/** Global search — history stored only on the device (privacy by default). */
export default function Search() {
  const [params, setParams] = useSearchParams();
  const urlQ = params.get("q") ?? "";
  const [raw, setRaw] = useState(urlQ);
  const q = useDebounced(raw, 350);
  useDocumentTitle(q ? `Search: ${q}` : "Search");

  const [history, setHistory] = useState<SearchHistoryEntry[]>([]);
  useEffect(() => setHistory(getSearchHistory()), []);

  const search = useQuery({
    queryKey: ["search", q],
    queryFn: () => searchService.search(q),
    enabled: q.trim().length >= 2,
  });

  // Fetch full org cards for the matched organizations
  const orgSlugs = search.data?.organizations?.map((o) => o.slug) ?? [];
  const orgs = useQuery({
    queryKey: ["search-org-cards", q],
    queryFn: () => orgService.list({ q, pageSize: 8 }),
    enabled: q.trim().length >= 2 && orgSlugs.length > 0,
  });

  useEffect(() => {
    if (q.trim().length >= 2) {
      addSearchHistory(q.trim());
      setHistory(getSearchHistory());
    }
  }, [q]);

  useEffect(() => {
    const next = new URLSearchParams(params);
    if (raw.trim().length >= 2) next.set("q", raw.trim());
    else next.delete("q");
    if (next.toString() !== params.toString()) setParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  return (
    <>
      <div className="container page-title-block">
        <span className="eyebrow">Search</span>
        <h1>Search SafePath</h1>
        <p className="lede">Organizations, services, posts, events and awareness articles. Your search history stays on this device only.</p>
      </div>

      <section className="section" style={{ paddingTop: 24 }}>
        <div className="container">
          <form
            className="filter-bar"
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              const next = new URLSearchParams();
              if (raw.trim()) next.set("q", raw.trim());
              setParams(next, { replace: true });
            }}
          >
            <Input className="input grow" autoFocus placeholder="Search organizations, services or locations…" value={raw} onChange={(e) => setRaw(e.target.value)} aria-label="Search" />
            <Button type="submit">
              <IconSearch size={16} /> Search
            </Button>
          </form>

          {history.length > 0 && (
            <div style={{ marginBottom: 26 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                <span className="eyebrow">Recent searches (on this device)</span>
                <button
                  className="link-quiet small"
                  style={{ background: "none", border: 0, cursor: "pointer" }}
                  onClick={() => {
                    clearSearchHistory();
                    setHistory([]);
                  }}
                >
                  Clear all
                </button>
              </div>
              <div className="chip-row">
                {history.map((h) => (
                  <span key={h.q} className="chip history-chip">
                    <button onClick={() => setRaw(h.q)}>{h.q}</button>
                    <button
                      className="rm"
                      aria-label={`Remove ${h.q} from history`}
                      onClick={() => {
                        removeSearchHistory(h.q);
                        setHistory(getSearchHistory());
                      }}
                    >
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
                        <path d="M18 6 6 18M6 6l12 12" />
                      </svg>
                    </button>
                  </span>
                ))}
              </div>
            </div>
          )}

          {q.trim().length < 2 ? (
            <EmptyState title="Type at least two characters" note="Try “legal aid Addis Ababa” or “counseling”." />
          ) : search.isLoading ? (
            <Spinner block />
          ) : (
            <>
              <h2 style={{ fontSize: 21, margin: "8px 0 16px" }}>Organizations</h2>
              <div className="grid-3">
                {(orgs.data?.organizations ?? (search.data?.organizations ?? []).map((o) => ({
                  id: o.slug,
                  slug: o.slug,
                  name: o.name,
                  description: o.description,
                  city: o.city,
                  region: o.region,
                  categorySlug: o.categorySlug,
                  orgType: "ngo",
                  address: null,
                  phone: null,
                  email: "",
                  website: null,
                  logoUrl: null,
                  coverUrl: null,
                  isVerified: true,
                  verifiedAt: null,
                  status: "verified",
                  services: [],
                  ratingAvg: null,
                  reviewCount: 0,
                  createdAt: "",
                })) as OrgCardType[]).map((org) => (
                  <OrgCard key={org.slug} org={org} />
                ))}
              </div>
              {(orgs.data?.organizations.length ?? 0) === 0 && search.data && <EmptyState title="No organizations matched" note="Try different words or browse by category." />}

              {((search.data?.posts?.length ?? 0) > 0 || (search.data?.events?.length ?? 0) > 0 || (search.data?.articles?.length ?? 0) > 0) && (
                <div className="grid-3" style={{ marginTop: 34 }}>
                  {(search.data?.posts ?? []).map((p) => (
                    <Link key={p.id} to={`/posts/${p.id}`} className="card card-hover" style={{ padding: 16 }}>
                      <span className="badge">Post</span>
                      <h3 style={{ fontSize: 15.5, marginTop: 8 }}>{p.title}</h3>
                    </Link>
                  ))}
                  {(search.data?.events ?? []).map((e) => (
                    <Link key={e.id} to={`/events/${e.id}`} className="card card-hover" style={{ padding: 16 }}>
                      <span className="badge">Event</span>
                      <h3 style={{ fontSize: 15.5, marginTop: 8 }}>{e.title}</h3>
                    </Link>
                  ))}
                  {(search.data?.articles ?? []).map((a) => (
                    <Link key={a.slug} to={`/awareness/${a.slug}`} className="card card-hover" style={{ padding: 16 }}>
                      <span className="badge">Awareness</span>
                      <h3 style={{ fontSize: 15.5, marginTop: 8 }}>{a.title}</h3>
                    </Link>
                  ))}
                </div>
              )}

              {(search.data?.services?.length ?? 0) > 0 && (
                <div style={{ marginTop: 30 }}>
                  <span className="eyebrow">Related services</span>
                  <div className="chip-row" style={{ marginTop: 10 }}>
                    {search.data!.services!.map((s) => (
                      <Link key={s.slug} to={`/organizations?service=${s.slug}`} className="chip">
                        {s.name}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </>
  );
}
