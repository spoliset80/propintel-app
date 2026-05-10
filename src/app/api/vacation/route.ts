// ─────────────────────────────────────────────────────────────────────────────
//  PropIntel – Vacation Rental API Route
//  GET /api/vacation — AirDNA scan across all target locations
// ─────────────────────────────────────────────────────────────────────────────

import { NextResponse } from "next/server";
import { fetchAllVacationLocations } from "@/lib/api/airdna";
import { VACATION_FILTERS, FINANCING } from "@/lib/filters";
import type { VacationListing } from "@/lib/types";

export const maxDuration = 30;

function calcStrCashOnCash(p: VacationListing): number | undefined {
  if (!p.annualRevenue || !p.price) return undefined;
  const grossRev = p.annualRevenue;
  const expenses = grossRev * FINANCING.strExpenseRatio;
  const noi = grossRev - expenses;
  const loan = p.price * (1 - FINANCING.downPaymentPct);
  const r = FINANCING.interestRate / 12;
  const n = FINANCING.loanTermYears * 12;
  const debtService = (loan * (r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1)) * 12;
  const downPayment = p.price * FINANCING.downPaymentPct;
  return ((noi - debtService) / downPayment) * 100;
}

function passesFilters(p: VacationListing): boolean {
  if (p.price > VACATION_FILTERS.maxPrice) return false;
  if (p.bedrooms < VACATION_FILTERS.minBedrooms) return false;
  if (p.capRate != null && p.capRate < VACATION_FILTERS.capRateMin) return false;
  if (p.grossYield != null && p.grossYield < VACATION_FILTERS.yieldMin) return false;
  if (p.occupancyRate != null && p.occupancyRate < VACATION_FILTERS.occupancyMin) return false;
  return true;
}

export async function GET() {
  try {
    const all = await fetchAllVacationLocations();
    const filtered = all
      .filter(passesFilters)
      .map((p) => ({ ...p, cashOnCash: calcStrCashOnCash(p) }))
      .sort((a, b) => (b.grossYield ?? 0) - (a.grossYield ?? 0));

    return NextResponse.json({
      results: filtered,
      total: filtered.length,
      scannedAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error("Vacation scan error:", err);
    return NextResponse.json({ error: "Scanner failed. Check API quota or key." }, { status: 502 });
  }
}
