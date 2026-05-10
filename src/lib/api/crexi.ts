// ─────────────────────────────────────────────────────────────────────────────
//  PropIntel – Crexi API Service
//  Commercial NNN listings via RapidAPI
// ─────────────────────────────────────────────────────────────────────────────

import type { CommercialListing } from "@/lib/types";
import { NNN_FILTERS } from "@/lib/filters";

const CREXI_HOST = "crexi-api.p.rapidapi.com";
const CREXI_URL = `https://${CREXI_HOST}/api/search`;

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function postWithRetry(
  url: string,
  options: RequestInit,
  maxRetries = 1          // keep retries low — 429s add up across 16 markets
): Promise<Response> {
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);  // 6s per request
    try {
      const res = await fetch(url, { ...options, signal: controller.signal });
      clearTimeout(timer);
      if (res.status === 429) return res;  // don't retry 429 — return immediately
      return res;
    } catch (err) {
      clearTimeout(timer);
      if (attempt === maxRetries) throw err;
      await delay(1000);
    }
  }
  return fetch(url, options);
}

function buildHeaders() {
  return {
    "Content-Type": "application/json",
    "x-rapidapi-host": CREXI_HOST,
    "x-rapidapi-key": process.env.RAPIDAPI_KEY!,
  };
}

function normalizeCrexiListing(raw: Record<string, unknown>): CommercialListing {
  const price = Number(raw.price ?? raw.list_price ?? raw.listPrice ?? 0);
  const sqft = Number(raw.size ?? raw.sqft ?? raw.square_feet ?? 0);
  const listedAt = String(raw.listed_at ?? raw.listedAt ?? raw.created_at ?? "");
  const hoursListed = listedAt
    ? (Date.now() - new Date(listedAt).getTime()) / 36e5
    : Infinity;

  return {
    id: String(raw.id ?? raw.listing_id ?? Math.random()),
    name: String(raw.name ?? raw.title ?? raw.address ?? ""),
    address: String(raw.address ?? raw.street ?? ""),
    city: String(raw.city ?? ""),
    state: String(raw.state ?? ""),
    lat: raw.lat ? Number(raw.lat) : raw.latitude ? Number(raw.latitude) : undefined,
    lng: raw.lng ? Number(raw.lng) : raw.longitude ? Number(raw.longitude) : undefined,
    price,
    capRate: raw.cap_rate ? Number(raw.cap_rate) : raw.capRate ? Number(raw.capRate) : undefined,
    noi: raw.noi ? Number(raw.noi) : undefined,
    leaseYearsRemaining: raw.lease_years_remaining
      ? Number(raw.lease_years_remaining)
      : raw.remainingLeaseTerm
        ? Number(raw.remainingLeaseTerm)
        : undefined,
    leaseType: String(raw.lease_type ?? raw.leaseType ?? ""),
    tenant: String(raw.tenant ?? raw.tenant_name ?? raw.tenantName ?? ""),
    trafficCount: raw.traffic_count
      ? Number(raw.traffic_count)
      : raw.vehiclesPerDay
        ? Number(raw.vehiclesPerDay)
        : undefined,
    propertyType: String(raw.property_type ?? raw.propertyType ?? ""),
    sqft: sqft || undefined,
    pricePerSqft: sqft > 0 ? Math.round(price / sqft) : undefined,
    listedAt,
    imageUrl: String(raw.image_url ?? raw.imageUrl ?? raw.thumbnail ?? ""),
    listingUrl: String(raw.url ?? raw.listing_url ?? raw.link ?? ""),
    source: "crexi",
    isNew: hoursListed < NNN_FILTERS.newListingAlertHours,
  };
}

export async function searchCrexi(
  location: string,
  page = 1,
  perPage = 50
): Promise<CommercialListing[]> {
  const payload = {
    location,
    page,
    per_page: perPage,
    filters: {
      property_types: ["retail", "office", "industrial", "net-lease"],
      lease_types: ["sale"],
      price_range: NNN_FILTERS.priceRange,
    },
    include_images: true,
    sort_by: "cap_rate",
    sort_order: "desc",
  };

  const res = await postWithRetry(CREXI_URL, {
    method: "POST",
    headers: buildHeaders(),
    body: JSON.stringify(payload),
    next: { revalidate: 3600 },
  } as RequestInit);

  if (!res.ok) {
    console.error(`Crexi API error for ${location}: ${res.status} ${res.statusText}`);
    return [];
  }

  const data = await res.json();
  const raw: Record<string, unknown>[] =
    data.listings ?? data.properties ?? data.data ?? [];

  return raw.map(normalizeCrexiListing);
}

// Sequential scan with a hard 22s wall-clock budget (leaves buffer for maxDuration=30)
export async function searchCrexiAllMarkets(): Promise<CommercialListing[]> {
  const all: CommercialListing[] = [];
  const seen = new Set<string>();
  const deadline = Date.now() + 22_000;

  for (const market of NNN_FILTERS.targetMarkets) {
    if (Date.now() >= deadline) {
      console.warn(`Crexi scan hit 22s budget — stopping at ${market}`);
      break;
    }
    try {
      const listings = await searchCrexi(market);
      for (const l of listings) {
        if (!seen.has(l.id)) {
          seen.add(l.id);
          all.push(l);
        }
      }
    } catch {
      console.warn(`Skipping market ${market} after error`);
    }
    await delay(300);
  }
  return all;
}
