import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useLang } from "../contexts/LanguageContext";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { orgService } from "../services/orgs";
import { OrgCard } from "../components/organizations/OrgCard";
import { CategoryIcon } from "../components/icons/CategoryIcon";
import { Button, Select, EmptyState, Spinner, Pagination } from "../components/common/ui";
import { AiAssistant } from "../components/organizations/AiAssistant";
import { IconCompass } from "../components/icons";

/** Journey A — category → location → organizations. */
export default function FindHelp() {
  useDocumentTitle("Find Help");
  const { lang } = useLang();
  const [params, setParams] = useSearchParams();

  const category = params.get("category") ?? "";
  const region = params.get("region") ?? "";
  const city = params.get("city") ?? "";
  const page = Number(params.get("page") ?? 1);
  const openAsk = params.get("ask") === "1";

  const cats = useQuery({ queryKey: ["categories"], queryFn: () => orgService.categories() });
  const locs = useQuery({ queryKey: ["locations"], queryFn: () => orgService.locations() });

  const results = useQuery({
    queryKey: ["organizations", "find-help", category, region, city, page],
    queryFn: () => orgService.list({ category: category || undefined, region: region || undefined, city: city || undefined, page, pageSize: 9 }),
  });

  const [aiOpen, setAiOpen] = useState(openAsk);
  const step = useMemo(() => (category && region ? 3 : category || region ? 2 : 1), [category, region]);

  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== "page") next.delete("page");
    setParams(next, { replace: true });
  };

  const cities = region
    ? (locs.data?.cities ?? [])
    : (locs.data?.cities ?? []);

  return (
    <>
      <div className="container page-title-block">
        <span className="eyebrow">Journey A</span>
        <h1>Find the right support</h1>
        <p className="lede">Two quick choices: what you need, and where you are. Then contact the organization directly — no account required.</p>
      </div>

      <section className="section" style={{ paddingTop: 32 }}>
        <div className="container">
          {/* Step 1 — category */}
          <p className="eyebrow" style={{ marginBottom: 14 }}>
            Step 1 — Choose a category
          </p>
          <div className="chip-row" style={{ marginBottom: 28 }}>
            <button className={category ? "chip" : "chip active"} onClick={() => setParam("category", "")}>
              All categories
            </button>
            {(cats.data?.categories ?? []).map((c) => (
              <button
                key={c.slug}
                className={category === c.slug ? "chip active" : "chip"}
                onClick={() => setParam("category", c.slug)}
              >
                <CategoryIcon icon={c.icon} size={16} />
                {lang === "am" && c.nameAm ? c.nameAm : c.name}
              </button>
            ))}
          </div>

          {/* Step 2 — location */}
          <p className="eyebrow" style={{ marginBottom: 14 }}>
            Step 2 — Choose your location
          </p>
          <div className="filter-bar">
            <IconCompass size={18} style={{ color: "var(--text-2)" }} />
            <Select className="select" value={region} onChange={(e) => { setParam("region", e.target.value); setParam("city", ""); }} aria-label="Region">
              <option value="">All regions</option>
              {(locs.data?.regions ?? []).map((r) => (
                <option key={r.name} value={r.name}>
                  {lang === "am" && r.nameAm ? r.nameAm : r.name}
                </option>
              ))}
            </Select>
            <Select className="select" value={city} onChange={(e) => setParam("city", e.target.value)} aria-label="City">
              <option value="">All cities</option>
              {cities.map((c) => (
                <option key={c.name} value={c.name}>
                  {lang === "am" && c.nameAm ? c.nameAm : c.name}
                </option>
              ))}
            </Select>
            <Button
              variant="ghost"
              onClick={() => {
                setParams(new URLSearchParams(), { replace: true });
              }}
            >
              Clear
            </Button>
            <Button variant="soft" onClick={() => setAiOpen(true)}>
              Not sure? Ask AI
            </Button>
          </div>

          {/* Results */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12, margin: "30px 0 18px", flexWrap: "wrap" }}>
            <h2 style={{ fontSize: 22 }}>
              {category || region || city ? "Organizations that can help" : "Organizations across Ethiopia"}
            </h2>
            {results.data && <span className="muted small">{results.data.pagination.total} found</span>}
          </div>

          {results.isLoading && <Spinner block />}
          {results.data && results.data.organizations.length === 0 && (
            <EmptyState
              title="No organizations match yet"
              note="Try a wider location, or ask SafePath AI to recommend organizations from the verified directory."
              action={
                <Button variant="soft" onClick={() => setAiOpen(true)}>
                  Ask AI
                </Button>
              }
            />
          )}
          <div className="grid-3">
            {(results.data?.organizations ?? []).map((org) => (
              <OrgCard key={org.id} org={org} />
            ))}
          </div>
          {results.data && (
            <Pagination page={page} totalPages={results.data.pagination.totalPages} onChange={(p) => setParam("page", String(p))} />
          )}
        </div>
      </section>

      {aiOpen && <AiAssistant mode="directory" onClose={() => setAiOpen(false)} />}
    </>
  );
}
