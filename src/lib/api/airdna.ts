// ─────────────────────────────────────────────────────────────────────────────
//  PropIntel – AirDNA API Service
//  Short-term rental for-sale listings via RapidAPI (airdna1.p.rapidapi.com)
// ─────────────────────────────────────────────────────────────────────────────

import type { VacationListing, MarketStats } from "@/lib/types";
import { VACATION_FILTERS } from "@/lib/filters";

const AIRDNA_HOST = "airdna1.p.rapidapi.com";

// ── Rate-limit helpers ────────────────────────────────────────────────────────
const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function fetchWithRetry(
  url: string,
  options: RequestInit,
  maxRetries = 2
): Promise<Response> {
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const res = await fetch(url, { ...options, signal: controller.signal });
      clearTimeout(timer);
      if (res.status !== 429) return res;
      const wait = Math.pow(2, attempt + 1) * 1000;
      console.warn(`AirDNA 429 — retry ${attempt + 1}/${maxRetries} in ${wait}ms`);
      await delay(wait);
    } catch (err) {
      clearTimeout(timer);
      if (attempt === maxRetries) throw err;
      await delay(2000);
    }
  }
  return fetch(url, options);
}

function buildHeaders() {
  return {
    "Content-Type": "application/json",
    "x-rapidapi-host": AIRDNA_HOST,
    "x-rapidapi-key": process.env.RAPIDAPI_KEY!,
  };
}

function featureFlags(address: string, marketName: string) {
  const text = (address + " " + marketName).toLowerCase();
  const isBeachfront = /beach|ocean|outer banks|isle of palms|hilton head|myrtle/.test(text);
  const isWaterfront = /waterfront|lake|river|sound|bay/.test(text);
  const features = VACATION_FILTERS.desiredFeatures.filter((f) =>
    text.includes(f.toLowerCase())
  );
  return { isBeachfront, isWaterfront, features };
}

// Real AirDNA response shape:
// { for_sale_properties: [ { estimates: {...}, property_details: {...} } ] }
function normalizeAirDNA(
  raw: { estimates: Record<string, unknown>; property_details: Record<string, unknown> },
  location: string
): VacationListing {
  const d = raw.property_details;
  const e = raw.estimates;

  const price = Number(d.list_price ?? 0);
  const loc = (d.location ?? {}) as Record<string, unknown>;
  const occ = Number(e.occupancy ?? 0);
  const occupancyRate = occ <= 1 ? occ * 100 : occ;
  const grossYield = e.estimated_yield ? Number(e.estimated_yield) : undefined;
  // AirDNA doesn't give cap_rate directly — estimate from yield minus ~35% expenses
  const capRate = grossYield ? grossYield * 0.65 : undefined;

  const address = String(d.address ?? "");
  const marketName = String(d.market_name ?? location);
  const { isBeachfront, isWaterfront, features } = featureFlags(address, marketName);

  return {
    id: String(d.for_sale_property_id ?? Math.random()),
    name: marketName,
    address,
    location: marketName || location,
    lat: loc.lat ? Number(loc.lat) : undefined,
    lng: loc.lng ? Number(loc.lng) : undefined,
    price,
    bedrooms: Number(d.bedrooms ?? 0),
    bathrooms: d.bathrooms ? Number(d.bathrooms) : undefined,
    capRate,
    grossYield,
    occupancyRate,
    annualRevenue: e.revenue ? Number(e.revenue) : undefined,
    avgDailyRate: e.adr ? Number(e.adr) : undefined,
    features,
    imageUrl: Array.isArray(d.images) && d.images.length > 0 ? String(d.images[0]) : "",
    listingUrl: "",
    source: "airdna",
    isBeachfront,
    isWaterfront,
  };
}

export async function fetchAirDNAForSale(
  location: string,
  offset = 0,
  pageSize = 50
): Promise<VacationListing[]> {
  const params = new URLSearchParams({
    offset: String(offset),
    page_size: String(pageSize),
    currency: "usd",
    location,
    sort: "estimated_yield",
    sort_direction: "descending",
  });

  const res = await fetchWithRetry(
    `https://${AIRDNA_HOST}/properties/forsale?${params}`,
    {
      headers: buildHeaders(),
      next: { revalidate: 3600 },
    }
  );

  if (!res.ok) {
    console.error(`AirDNA error for ${location}: ${res.status}`);
    return [];
  }

  const data = await res.json();
  const raw: { estimates: Record<string, unknown>; property_details: Record<string, unknown> }[] =
    data.for_sale_properties ?? data.properties ?? data.listings ?? [];

  return raw.map((p) => normalizeAirDNA(p, location));
}

export async function fetchAirDNAMarketStats(
  location: string
): Promise<MarketStats | null> {
  const params = new URLSearchParams({ location, currency: "usd" });
  const res = await fetchWithRetry(
    `https://${AIRDNA_HOST}/market/search?${params}`,
    { headers: buildHeaders(), next: { revalidate: 3600 } } as RequestInit
  );

  if (!res.ok) return null;
  const data = await res.json();

  return {
    location,
    avgOccupancy: data.occupancy ?? data.avg_occupancy ?? data.occupancy_rate,
    avgDailyRate: data.avg_daily_rate ?? data.adr,
    totalListings: data.total ?? data.count,
  };
}

// Sequential with gap between calls to avoid hitting rate limits
export async function fetchAllVacationLocations(): Promise<VacationListing[]> {
  const all: VacationListing[] = [];
  for (const { query } of VACATION_FILTERS.preferredLocations) {
    try {
      const listings = await fetchAirDNAForSale(query);
      all.push(...listings);
    } catch {
      console.warn(`Skipping vacation location ${query} after error`);
    }
    await delay(1000);
  }
  return all;
}
