import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { emergencyService } from "../services/emergency";
import { useGeolocation, PoliceMap } from "../components/emergency/PoliceMap";
import { Button, EmptyState, Input, Spinner } from "../components/common/ui";
import { IconEmergency, IconLocation, IconPrivacy } from "../components/icons";
import { formatDate } from "../utils/format";

/**
 * Emergency section — verified Ethiopian numbers with sources, and optional
 * nearby police station discovery (OpenStreetMap). Honest about what is and
 * is not verified; never dispatches or contacts services automatically.
 */
export default function Emergency() {
  useDocumentTitle("Emergency");
  const geo = useGeolocation();
  const [manualQuery, setManualQuery] = useState("");
  const [showManual, setShowManual] = useState(false);
  const [origin, setOrigin] = useState<{ lat: number; lon: number } | null>(null);

  const contacts = useQuery({ queryKey: ["emergency-contacts"], queryFn: () => emergencyService.contacts() });

  const police = useQuery({
    queryKey: ["police", origin?.lat, origin?.lon],
    queryFn: () => emergencyService.policeNear(origin!.lat, origin!.lon, 8000),
    enabled: origin !== null,
  });

  const geocode = useQuery({
    queryKey: ["geocode", manualQuery],
    queryFn: () => emergencyService.geocode(manualQuery),
    enabled: manualQuery.length >= 3,
  });

  // When the browser grants permission, immediately use the coordinates.
  useEffect(() => {
    if (geo.coords && !origin) {
      setOrigin(geo.coords);
      setShowManual(false);
    }
  }, [geo.coords, origin]);

  const applyCoords = (lat: number, lon: number) => {
    setOrigin({ lat, lon });
    setShowManual(false);
  };

  return (
    <>
      <div className="container" style={{ paddingTop: 40 }}>
        <div className="emergency-hero">
          <span className="eyebrow" style={{ color: "var(--danger)" }}>
            Every page · one tap away
          </span>
          <h1>Emergency help</h1>
          <p style={{ color: "var(--text)", maxWidth: 640, marginTop: 8 }}>
            Verified emergency numbers for Ethiopia, each with its verification source and last-checked date. If you are in immediate
            danger, call now — do not wait.
          </p>
        </div>
      </div>

      {/* Verified numbers */}
      <section className="section" style={{ paddingTop: 36 }}>
        <div className="container">
          <h2 style={{ fontSize: 24, marginBottom: 6 }}>Verified emergency contacts</h2>
          <p className="muted small" style={{ marginBottom: 22 }}>
            SafePath does not invent numbers. Every entry below carries the source used to verify it and the date it was last checked.
            Coverage and availability can vary by region — always confirm locally where noted.
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {(contacts.data?.contacts ?? []).map((c) => (
              <div key={c.id} className="card emergency-card">
                <div>
                  <b style={{ fontFamily: "var(--font-heading)", fontSize: 15.5 }}>{c.serviceName}</b>
                  <div className="meta">
                    {c.areaServed}
                    {c.availability ? ` · ${c.availability}` : ""}
                  </div>
                  <div className="meta" style={{ marginTop: 4 }}>
                    <span className={c.isVerified ? "badge badge-verified" : "badge badge-pending"}>
                      {c.isVerified ? "Verified" : "Unverified"}
                    </span>{" "}
                    <span>
                      Last checked {formatDate(c.lastCheckedAt)} ·{" "}
                      <a href={c.sourceUrl} target="_blank" rel="noopener noreferrer" className="link-quiet">
                        source
                      </a>
                    </span>
                  </div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div className="num">{c.number}</div>
                  <a href={`tel:${c.number}`} className="btn btn-danger btn-sm" style={{ marginTop: 4 }}>
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden>
                      <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z" />
                    </svg>
                    Call
                  </a>
                </div>
              </div>
            ))}
            {contacts.isLoading && <Spinner block />}
          </div>
        </div>
      </section>

      {/* Nearby police */}
      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container">
          <h2 style={{ fontSize: 24, marginBottom: 6 }}>Find nearby police stations</h2>
          <p className="muted small" style={{ marginBottom: 22, display: "flex", gap: 8, alignItems: "flex-start" }}>
            <IconPrivacy size={16} style={{ flexShrink: 0, marginTop: 2 }} />
            Location is used only to search OpenStreetMap for stations near you — it is never stored on our servers. Station listings come
            from community data and are NOT an official police directory. SafePath never contacts or dispatches police automatically.
          </p>

          <div className="filter-bar">
            {!origin && (
              <Button
                onClick={() => {
                  if (geo.status === "idle") {
                    geo.request();
                    // origin is set automatically by the effect when permission is granted
                  } else if (geo.coords) {
                    applyCoords(geo.coords.lat, geo.coords.lon);
                  } else {
                    setShowManual(true);
                  }
                }}
                disabled={geo.status === "requesting"}
              >
                <IconLocation size={16} />
                {geo.status === "requesting" ? "Requesting location…" : "Use my location"}
              </Button>
            )}
            {!origin && (
              <Button variant="ghost" onClick={() => setShowManual((v) => !v)}>
                Search a location instead
              </Button>
            )}
            {origin && (
              <>
                <span className="badge badge-info" style={{ alignSelf: "center" }}>
                  Searching around {origin.lat.toFixed(3)}, {origin.lon.toFixed(3)}
                </span>
                <Button variant="ghost" onClick={() => setShowManual((v) => !v)}>
                  Change location
                </Button>
              </>
            )}
          </div>

          {showManual && (
            <div className="card info-card" style={{ marginBottom: 20 }}>
              <h3>Search a place</h3>
              <Input
                placeholder="e.g. Hawassa, Piassa Addis Ababa…"
                value={manualQuery}
                onChange={(e) => setManualQuery(e.target.value)}
                aria-label="Search location"
              />
              {geocode.data && geocode.data.results.length > 0 && (
                <div style={{ marginTop: 12 }}>
                  {geocode.data.results.map((r) => (
                    <button key={`${r.lat},${r.lon}`} className="chip" style={{ margin: 4 }} onClick={() => applyCoords(r.lat, r.lon)}>
                      <IconLocation size={14} /> {r.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {geo.status === "denied" && !origin && (
            <div className="form-banner info">
              Location permission was not granted. No problem — search a place by name above instead.
            </div>
          )}

          {/* permission explanation flow */}
          {!origin && !showManual && geo.status === "idle" && (
            <div className="card info-card" style={{ marginBottom: 20 }}>
              <h3>Why we need your location</h3>
              <p className="muted">
                Your coordinates are sent to OpenStreetMap's Overpass service to find police stations within ~8 km of you. The request is
                proxied through SafePath's API, coordinates are not stored, and nothing about your visit is saved to a profile. If you
                prefer not to share location, use the manual search.
              </p>
            </div>
          )}

          {origin && (
            <>
              {police.isLoading && <Spinner block />}
              {police.data && !police.data.available && (
                <EmptyState title="Directory temporarily unavailable" note={police.data.message} icon={<IconEmergency size={28} />} />
              )}
              {police.data?.available && (
                <div className="profile-layout">
                  <PoliceMap stations={police.data.stations} origin={police.data.origin} />
                  <div className="card info-card" style={{ maxHeight: 420, overflowY: "auto" }}>
                    <h3>Stations ({police.data.stations.length})</h3>
                    {police.data.stations.length === 0 && <p className="muted">No stations found in this radius. Try a wider area.</p>}
                    {police.data.stations.map((s) => (
                      <div key={s.id} className="police-item">
                        <div>
                          <b style={{ fontFamily: "var(--font-heading)" }}>{s.name}</b>
                          <div className="muted small">{s.openingHours ?? "Hours unknown"}</div>
                        </div>
                        <div style={{ textAlign: "right" }}>
                          <span className="badge badge-neutral">{s.distanceKm} km</span>
                          <div>
                            <a
                              href={`https://www.openstreetmap.org/directions?to=${s.lat},${s.lon}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="link-quiet small"
                            >
                              Directions ↗
                            </a>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {police.data?.available && <p className="muted small" style={{ marginTop: 12 }}>{police.data.disclaimer}</p>}
            </>
          )}
        </div>
      </section>
    </>
  );
}
