// ─────────────────────────────────────────────────────────────────────────────
//  PropIntel – NNN Watchdog
//  Polls Crexi every hour and fires alerts for new listings or cap-rate targets
//  reached after a price drop. Runs as a Next.js Route Handler (GET /api/watchdog)
// ─────────────────────────────────────────────────────────────────────────────

import { NextResponse } from "next/server";
import { searchCrexiAllMarkets } from "@/lib/api/crexi";
import { underwriteListing } from "@/lib/underwriting";
import { NNN_FILTERS } from "@/lib/filters";
import type { WatchdogAlert, CommercialListing } from "@/lib/types";

// Simple in-memory store — swap for Redis / DB in production
const seenIds = new Set<string>();

function buildAlert(
  listing: CommercialListing,
  type: WatchdogAlert["type"],
  message: string
): WatchdogAlert {
  return {
    id: `${type}-${listing.id}-${Date.now()}`,
    type,
    listing,
    triggeredAt: new Date().toISOString(),
    message,
  };
}

async function sendWebhook(alerts: WatchdogAlert[]) {
  const url = process.env.ALERT_WEBHOOK_URL;
  if (!url || alerts.length === 0) return;

  const body = {
    text: `🔔 PropIntel Watchdog — ${alerts.length} new alert(s)`,
    attachments: alerts.map((a) => ({
      color: a.type === "new-listing" ? "#00c851" : "#ffbb33",
      title: a.message,
      text: `📍 ${a.listing.address} | 💰 $${(a.listing.price / 1e6).toFixed(2)}M`,
      title_link: (a.listing as CommercialListing).listingUrl ?? "",
    })),
  };

  await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }).catch(console.error);
}

export async function GET() {
  try {
    const listings = await searchCrexiAllMarkets();
    const alerts: WatchdogAlert[] = [];

    for (const listing of listings) {
      const result = underwriteListing(listing);
      if (result.recommendation === "pass") continue;

      // Alert: brand new listing (< 48 hrs)
      if (listing.isNew && !seenIds.has(listing.id)) {
        seenIds.add(listing.id);
        alerts.push(
          buildAlert(
            listing,
            "new-listing",
            `🆕 New ${listing.tenant ?? "NNN"} listing — ${listing.capRate?.toFixed(2)}% cap — ${listing.city}, ${listing.state}`
          )
        );
      }

      // Alert: cap rate hit target after price drop
      if (
        listing.isPriceDrop &&
        listing.capRate != null &&
        listing.capRate >= NNN_FILTERS.priceDipCapRateThreshold
      ) {
        alerts.push(
          buildAlert(
            listing,
            "cap-rate-target",
            `📉 Price drop hit ${listing.capRate?.toFixed(2)}% cap target — ${listing.tenant} — ${listing.city}, ${listing.state}`
          )
        );
      }
    }

    await sendWebhook(alerts);

    return NextResponse.json({
      scannedAt: new Date().toISOString(),
      totalScanned: listings.length,
      alertsTriggered: alerts.length,
      alerts,
    });
  } catch (err) {
    console.error("Watchdog error:", err);
    return NextResponse.json({ error: "Watchdog scan failed" }, { status: 500 });
  }
}
