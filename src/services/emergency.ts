import { api } from "./api";

export interface EmergencyContactInfo {
  id: string;
  serviceName: string;
  number: string;
  areaServed: string;
  availability: string | null;
  sourceUrl: string;
  isVerified: boolean;
  lastCheckedAt: string;
}

export interface PoliceStation {
  id: string;
  name: string;
  lat: number;
  lon: number;
  distanceKm: number;
  address: string | null;
  phone: string | null;
  openingHours: string | null;
  osmUrl: string;
}

export const emergencyService = {
  contacts() {
    return api<{ contacts: EmergencyContactInfo[] }>("/emergency/contacts");
  },
  policeNear(lat: number, lon: number, radius = 8000) {
    return api<{
      origin: { lat: number; lon: number };
      radiusKm: number;
      source: string;
      verified: boolean;
      available?: boolean;
      message?: string;
      disclaimer: string;
      stations: PoliceStation[];
    }>("/emergency/police", { query: { lat, lon, radius } });
  },
  geocode(q: string) {
    return api<{ results: { lat: number; lon: number; name: string; type: string }[] }>("/emergency/geocode", {
      query: { q },
    });
  },
};
