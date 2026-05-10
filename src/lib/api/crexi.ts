// ─────────────────────────────────────────────────────────────────────────────
//  PropIntel – Crexi API Service
//  Commercial NNN listings via RapidAPI
// ─────────────────────────────────────────────────────────────────────────────

import type { CommercialListing } from "@/lib/types";
import { NNN_FILTERS } from "@/lib/filters";

const CREXI_HOST = "crexi-api.p.rapidapi.com";
const CREXI_URL = `https://${CREXI_HOST}/api/search`;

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

  const res = await fetch(CREXI_URL, {
    method: "POST",
    headers: buildHeaders(),
    body: JSON.stringify(payload),
    next: { revalidate: 3600 }, // cache 1 hour
  });

  if (!res.ok) {
    throw new Error(`Crexi API error: ${res.status} ${res.statusText}`);
  }

  const data = await res.json();
  const raw: Record<string, unknown>[] =
    data.listings ?? data.properties ?? data.data ?? [];

  return raw.map(normalizeCrexiListing);
}

export async function searchCrexiAllMarkets(): Promise<CommercialListing[]> {
  const results = await Promise.allSettled(
    NNN_FILTERS.targetMarkets.map((market) => searchCrexi(market))
  );

  return results.flatMap((r) => (r.status === "fulfilled" ? r.value : []));
}
