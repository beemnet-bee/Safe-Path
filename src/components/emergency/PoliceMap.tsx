import { useEffect, useMemo, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { PoliceStation } from "../../services/emergency";

/** Custom SVG pin (no default marker asset issues under bundlers). */
function pinIcon(color: string): L.DivIcon {
  return L.divIcon({
    className: "",
    html: `<svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden><path d="M12 21s6.5-6 6.5-11a6.5 6.5 0 0 0-13 0C5.5 15 12 21 12 21Z" fill="${color}" stroke="#fff" stroke-width="1.4"/><circle cx="12" cy="9.8" r="2.3" fill="#fff"/></svg>`,
    iconSize: [28, 28],
    iconAnchor: [14, 28],
    popupAnchor: [0, -28],
  });
}

function Recenter({ lat, lon }: { lat: number; lon: number }) {
  const map = useMap();
  useEffect(() => {
    map.setView([lat, lon], 13);
  }, [lat, lon, map]);
  return null;
}

export function PoliceMap({ stations, origin }: { stations: PoliceStation[]; origin: { lat: number; lon: number } }) {
  const userIcon = useMemo(() => pinIcon("#3C6FC4"), []);
  const policeIcon = useMemo(() => pinIcon("#A8D65E"), []);
  return (
    <div className="map-box">
      <MapContainer center={[origin.lat, origin.lon]} zoom={12} scrollWheelZoom={false} style={{ height: "100%" }}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <Recenter lat={origin.lat} lon={origin.lon} />
        <Marker position={[origin.lat, origin.lon]} icon={userIcon}>
          <Popup>You are here (approximate)</Popup>
        </Marker>
        {stations.map((s) => (
          <Marker key={s.id} position={[s.lat, s.lon]} icon={policeIcon}>
            <Popup>
              <b>{s.name}</b>
              <br />
              {s.distanceKm} km (straight line)
              {s.phone && (
                <>
                  <br />
                  <a href={`tel:${s.phone}`}>{s.phone}</a>
                </>
              )}
              <br />
              <a href={`https://www.openstreetmap.org/directions?to=${s.lat},${s.lon}`} target="_blank" rel="noopener noreferrer">
                Directions ↗
              </a>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}

/** Geolocation permission flow with manual search fallback. */
export function useGeolocation() {
  const [coords, setCoords] = useState<{ lat: number; lon: number } | null>(null);
  const [status, setStatus] = useState<"idle" | "requesting" | "granted" | "denied" | "unavailable">("idle");

  const request = () => {
    if (!navigator.geolocation) {
      setStatus("unavailable");
      return;
    }
    setStatus("requesting");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lon: pos.coords.longitude });
        setStatus("granted");
      },
      () => setStatus("denied"),
      { timeout: 10_000, maximumAge: 5 * 60_000 }
    );
  };

  return { coords, status, request, setCoords, setStatus };
}
