// ─────────────────────────────────────────────────────────────────────────────
//  PropIntel – Commercial NNN API Route
//  GET /api/commercial — server-side scan + underwriting
// ─────────────────────────────────────────────────────────────────────────────

import { NextResponse } from "next/server";
import { scanNNNDeals } from "@/lib/underwriting";

export const maxDuration = 30;

export async function GET() {
  try {
    const results = await scanNNNDeals();
    return NextResponse.json({ results, scannedAt: new Date().toISOString() });
  } catch (err) {
    console.error("Commercial scan error:", err);
    return NextResponse.json({ error: "Scanner failed. Check API quota or key." }, { status: 502 });
  }
}
