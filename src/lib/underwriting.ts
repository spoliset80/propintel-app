// ─────────────────────────────────────────────────────────────────────────────
//  PropIntel – Underwriting Engine
//  Pure scoring logic + one async Server Action (scanNNNDeals)
// ─────────────────────────────────────────────────────────────────────────────

import type { CommercialListing, UnderwrightingResult } from "@/lib/types";
import { NNN_FILTERS, FINANCING, TENANT_CREDIT } from "@/lib/filters";
import { searchCrexiAllMarkets } from "@/lib/api/crexi";

// ── Scoring weights ───────────────────────────────────────────────────────────
const WEIGHTS = {
  capRate: 30,
  leaseLength: 25,
  tenantQuality: 20,
  trafficCount: 15,
  newListing: 10,
};

function scoreCapRate(capRate?: number): { score: number; flag?: string } {
  // Unknown = give partial credit (50%) — API often omits this field
  if (capRate == null) return { score: WEIGHTS.capRate * 0.5, flag: "cap rate not listed — verify with broker" };
  if (capRate >= NNN_FILTERS.capRateMin && capRate <= NNN_FILTERS.capRateMax)
    return { score: WEIGHTS.capRate };
  if (capRate > NNN_FILTERS.capRateMax)
    return { score: WEIGHTS.capRate * 0.85, flag: "cap rate above target range (verify NOI)" };
  if (capRate >= NNN_FILTERS.capRateMin - 1.0)
    return { score: WEIGHTS.capRate * 0.6, flag: `cap rate ${capRate}% — slightly below ${NNN_FILTERS.capRateMin}% target` };
  return { score: WEIGHTS.capRate * 0.2, flag: `cap rate ${capRate}% below target ${NNN_FILTERS.capRateMin}%` };
}

function scoreLeaseLength(years?: number): { score: number; flag?: string } {
  // Unknown = partial credit — many listings omit this
  if (years == null) return { score: WEIGHTS.leaseLength * 0.5, flag: "lease term not listed — request OMs" };
  if (years >= NNN_FILTERS.minLeaseYearsRemaining) return { score: WEIGHTS.leaseLength };
  if (years >= NNN_FILTERS.minLeaseYearsRemaining - 3)
    return { score: WEIGHTS.leaseLength * 0.6, flag: `lease ${years} yrs — close to ${NNN_FILTERS.minLeaseYearsRemaining}yr minimum` };
  if (years >= 5)
    return { score: WEIGHTS.leaseLength * 0.3, flag: `lease only ${years} yrs remaining` };
  return { score: 0, flag: `lease only ${years} yrs remaining (min ${NNN_FILTERS.minLeaseYearsRemaining})` };
}

function scoreTenant(tenant?: string): { score: number; flag?: string } {
  if (!tenant) return { score: WEIGHTS.tenantQuality * 0.3, flag: "tenant unknown" };
  const matched = NNN_FILTERS.targetTenants.find((t) =>
    tenant.toLowerCase().includes(t.toLowerCase())
  );
  if (matched) return { score: WEIGHTS.tenantQuality };
  return { score: WEIGHTS.tenantQuality * 0.5, flag: `tenant "${tenant}" not in target list` };
}

function scoreTraffic(vpd?: number): { score: number; flag?: string } {
  if (vpd == null) return { score: WEIGHTS.trafficCount * 0.5, flag: "traffic count not available" };
  if (vpd >= NNN_FILTERS.trafficCountMin) return { score: WEIGHTS.trafficCount };
  if (vpd >= NNN_FILTERS.trafficCountMin * 0.8)
    return { score: WEIGHTS.trafficCount * 0.5, flag: `VPD ${vpd.toLocaleString()} below ${NNN_FILTERS.trafficCountMin.toLocaleString()} target` };
  return { score: 0, flag: `low traffic: ${vpd.toLocaleString()} VPD` };
}

// ── Financing math helpers ────────────────────────────────────────────────────
function calcAnnualDebtService(price: number): number {
  const loan = price * (1 - FINANCING.downPaymentPct);
  const r = FINANCING.interestRate / 12;
  const n = FINANCING.loanTermYears * 12;
  const monthly = loan * (r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
  return monthly * 12;
}

function calcShadowYield(listing: CommercialListing): number | undefined {
  if (!listing.price) return undefined;
  // Use sqft-based market rent if available, else price × market cap rate
  const shadowNOI = listing.sqft
    ? listing.sqft * FINANCING.marketRentPerSqft
    : listing.price * FINANCING.marketCapRate;
  return (shadowNOI / listing.price) * 100;
}

function calcCashOnCash(listing: CommercialListing): { coc?: number; debtService?: number } {
  if (!listing.price) return {};
  const noi = listing.noi
    ?? (listing.capRate ? listing.price * (listing.capRate / 100) : listing.price * FINANCING.marketCapRate);
  const debtService = calcAnnualDebtService(listing.price);
  const downPayment = listing.price * FINANCING.downPaymentPct;
  const annualCashFlow = noi - debtService;
  return {
    coc: (annualCashFlow / downPayment) * 100,
    debtService,
  };
}

export function underwriteListing(listing: CommercialListing): UnderwrightingResult {
  const cap = scoreCapRate(listing.capRate);
  const lease = scoreLeaseLength(listing.leaseYearsRemaining);
  const tenant = scoreTenant(listing.tenant);
  const traffic = scoreTraffic(listing.trafficCount);
  const newBonus = listing.isNew ? WEIGHTS.newListing : 0;

  const overallScore = Math.round(
    cap.score + lease.score + tenant.score + traffic.score + newBonus
  );

  const flags = [cap.flag, lease.flag, tenant.flag, traffic.flag].filter(Boolean) as string[];

  const recommendation: UnderwrightingResult["recommendation"] =
    overallScore >= 80 ? "strong-buy" : overallScore >= 50 ? "review" : "pass";

  const shadowYield = calcShadowYield(listing);
  const { coc, debtService } = calcCashOnCash(listing);

  // Tenant credit rating from our lookup map
  const tenantCreditRating = listing.tenant
    ? Object.entries(TENANT_CREDIT).find(([k]) =>
        listing.tenant!.toLowerCase().includes(k.toLowerCase())
      )?.[1]
    : undefined;

  return {
    listing,
    meetsCapRate: (listing.capRate ?? 0) >= NNN_FILTERS.capRateMin &&
                  (listing.capRate ?? 99) <= NNN_FILTERS.capRateMax,
    meetsLeaseLength: (listing.leaseYearsRemaining ?? 0) >= NNN_FILTERS.minLeaseYearsRemaining,
    meetsTrafficCount: (listing.trafficCount ?? 0) >= NNN_FILTERS.trafficCountMin,
    isTenantTargeted: NNN_FILTERS.targetTenants.some((t) =>
      listing.tenant?.toLowerCase().includes(t.toLowerCase())
    ),
    overallScore,
    flags,
    recommendation,
    shadowYield,
    cashOnCash: coc,
    annualDebtService: debtService,
    tenantCreditRating,
  };
}

// Only filter out if score is < 20 (truly bad deals)
export async function scanNNNDeals(): Promise<UnderwrightingResult[]> {
  "use server";
  const listings = await searchCrexiAllMarkets();
  return listings
    .map(underwriteListing)
    .filter((r) => r.overallScore >= 20)  // show everything except clear fails
    .sort((a, b) => b.overallScore - a.overallScore);
}
