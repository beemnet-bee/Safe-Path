import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { useDebounced } from "../hooks/useDebounced";
import { orgService } from "../services/orgs";
import { OrgCard } from "../components/organizations/OrgCard";
import { Button, Select, Input, EmptyState, Spinner, Pagination } from "../components/common/ui";
import { IconSearch } from "../components/icons";

const PAGE_SIZE = 12;

/** Public organization directory: search, filters, verified-only, pagination. */
export default function Organizations() {
  useDocumentTitle("Organizations");
  const [params, setParams] = useSearchParams();

  const [qRaw, setQRaw] = useState(params.get("q") ?? "");
  const q = useDebounced(qRaw, 350);
  const category = params.get("category") ?? "";
  const region = params.get("region") ?? "";
  const city = params.get("city") ?? "";
  const service = params.get("service") ?? "";
  const verifiedOnly = params.get("verified") === "1";
  const page = Number(params.get("page") ?? 1);

  const cats = useQuery({ queryKey: ["categories"], queryFn: () => orgService.categories() });
  const locs = useQuery({ queryKey: ["locations"], queryFn: () => orgService.locations() });

  const results = useQuery({
    queryKey: ["organizations", "directory", q, category, region, city, service, verifiedOnly, page],
    queryFn: () =>
      orgService.list({
        q: q || undefined,
        category: category || undefined,
        region: region || undefined,
        city: city || undefined,
        service: service || undefined,
        verifiedOnly,
        page,
        pageSize: PAGE_SIZE,
      }),
    placeholderData: keepPreviousData,
  });

  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== "page") next.delete("page");
    setParams(next, { replace: true });
  };

  return (
    <>
      <div className="container page-title-block">
        <span className="eyebrow">Directory</span>
        <h1>Organizations</h1>
        <p className="lede">
          Browse without an account. Every organization with a Verified badge has had its license reviewed by SafePath administrators.
        </p>
      </div>

      <section className="section" style={{ paddingTop: 24 }}>
        <div className="container">
          <form
            className="filter-bar"
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              setParam("q", qRaw);
            }}
          >
            <Input
              className="input grow"
              placeholder="Search organizations, services or locations…"
              value={qRaw}
              onChange={(e) => setQRaw(e.target.value)}
              onBlur={() => setParam("q", qRaw)}
              aria-label="Search organizations"
            />
            <Select value={category} onChange={(e) => setParam("category", e.target.value)} aria-label="Category">
              <option value="">All categories</option>
              {(cats.data?.categories ?? []).map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </Select>
            <Select value={region} onChange={(e) => { setParam("region", e.target.value); setParam("city", ""); }} aria-label="Region">
              <option value="">All regions</option>
              {(locs.data?.regions ?? []).map((r) => (
                <option key={r.name} value={r.name}>
                  {r.name}
                </option>
              ))}
            </Select>
            <Select value={city} onChange={(e) => setParam("city", e.target.value)} aria-label="City">
              <option value="">All cities</option>
              {(locs.data?.cities ?? []).map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
            </Select>
            <Select value={service} onChange={(e) => setParam("service", e.target.value)} aria-label="Service">
              <option value="">All services</option>
              {(cats.data?.services ?? []).map((s) => (
                <option key={s.slug} value={s.slug}>
                  {s.name}
                </option>
              ))}
            </Select>
            <button
              type="button"
              className={verifiedOnly ? "chip active" : "chip"}
              onClick={() => setParam("verified", verifiedOnly ? "" : "1")}
              aria-pressed={verifiedOnly}
            >
              Verified only
            </button>
            <Button variant="ghost" onClick={() => setParams(new URLSearchParams(), { replace: true })}>
              Clear
            </Button>
          </form>

          {results.isLoading && <Spinner block />}
          {results.data && results.data.organizations.length === 0 && (
            <EmptyState
              title="No organizations found"
              note="Try different filters or a broader location."
              icon={<IconSearch size={30} />}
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
    </>
  );
}
