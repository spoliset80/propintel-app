"use client";

import { useQuery } from "@tanstack/react-query";
import type { UnderwrightingResult } from "@/lib/types";

// ── Credit rating color ───────────────────────────────────────────────────────
function ratingColor(rating?: string) {
  if (!rating) return "text-white/30";
  if (rating.startsWith("A")) return "text-emerald-400";
  if (rating.startsWith("BB")) return "text-amber-400";
  if (rating.startsWith("B")) return "text-orange-400";
  return "text-white/60";
}

// ── Score bar ─────────────────────────────────────────────────────────────────
function ScoreBar({ score }: { score: number }) {
  const color = score >= 80 ? "bg-emerald-500" : score >= 50 ? "bg-amber-500" : "bg-red-500";
  return (
    <div className="w-full bg-white/10 rounded-full h-1.5 mt-1">
      <div className={`${color} h-1.5 rounded-full transition-all`} style={{ width: `${score}%` }} />
    </div>
  );
}

// ── Lease Clock ───────────────────────────────────────────────────────────────
function LeaseClock({ years }: { years?: number }) {
  if (years == null) return (
    <div className="mt-3">
      <div className="flex items-center justify-between text-xs text-white/30 mb-1">
        <span>⏱ Lease Clock</span><span>Unknown</span>
      </div>
      <div className="w-full bg-white/10 rounded-full h-2">
        <div className="bg-white/20 h-2 rounded-full w-1/3" />
      </div>
    </div>
  );

  const MAX = 20;
  const pct = Math.min((years / MAX) * 100, 100);
  const color = years >= 15 ? "bg-emerald-500" : years >= 10 ? "bg-green-400" : years >= 5 ? "bg-amber-500" : "bg-red-500";
  const label = years >= 15 ? "🔒 Bond-like" : years >= 10 ? "✅ Solid" : years >= 5 ? "⚠ Moderate" : "🔴 Short";

  return (
    <div className="mt-3">
      <div className="flex items-center justify-between text-xs mb-1">
        <span className="text-white/40">⏱ Lease Clock</span>
        <span className="font-semibold text-white">{years} yrs <span className="text-white/40 font-normal">— {label}</span></span>
      </div>
      <div className="w-full bg-white/10 rounded-full h-2">
        <div className={`${color} h-2 rounded-full transition-all`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

// ── Badge map ─────────────────────────────────────────────────────────────────
const BADGE: Record<string, string> = {
  "strong-buy": "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
  review:       "bg-amber-500/20 text-amber-400 border-amber-500/30",
  pass:         "bg-red-500/20 text-red-400 border-red-500/30",
};

// ── Stat cell ─────────────────────────────────────────────────────────────────
function Stat({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div>
      <span className="text-white/40">{label}: </span>
      <span className={highlight ? "text-emerald-400 font-semibold" : "text-white/80"}>{value}</span>
    </div>
  );
}

// ── Deal Card ─────────────────────────────────────────────────────────────────
function DealCard({ result }: { result: UnderwrightingResult }) {
  const { listing, recommendation, overallScore, flags, shadowYield, cashOnCash, annualDebtService, tenantCreditRating } = result;

  const fmt$ = (n?: number) => n ? `$${(n / 1e6).toFixed(2)}M` : "—";
  const fmtPct = (n?: number) => n != null ? `${n.toFixed(1)}%` : "—";

  return (
    <div className="bg-white/5 border border-white/10 rounded-xl p-4 hover:border-emerald-500/30 transition-all">
      {/* Header */}
      <div className="flex items-start justify-between gap-2 mb-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <p className="font-semibold text-white truncate">{listing.tenant || listing.name}</p>
            {tenantCreditRating && (
              <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border border-white/10 bg-white/5 shrink-0 ${ratingColor(tenantCreditRating)}`}>
                {tenantCreditRating}
              </span>
            )}
            {listing.isNew && (
              <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/30 shrink-0">NEW</span>
            )}
          </div>
          <p className="text-sm text-white/50">{listing.city}, {listing.state}</p>
        </div>
        <span className={`text-xs px-2 py-1 rounded-full border font-medium shrink-0 ${BADGE[recommendation]}`}>
          {recommendation.replace("-", " ").toUpperCase()}
        </span>
      </div>

      {/* Core stats */}
      <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm mb-3">
        <Stat label="Price"    value={fmt$(listing.price)} />
        <Stat label="Cap Rate" value={fmtPct(listing.capRate)} highlight={result.meetsCapRate} />
        <Stat label="VPD"      value={listing.trafficCount ? listing.trafficCount.toLocaleString() : "—"} highlight={result.meetsTrafficCount} />
        <Stat label="Sq Ft"    value={listing.sqft ? listing.sqft.toLocaleString() : "—"} />
      </div>

      {/* Lease Clock */}
      <LeaseClock years={listing.leaseYearsRemaining} />

      {/* Intel row — Shadow Yield + CoC */}
      <div className="mt-3 grid grid-cols-2 gap-2">
        <div className="bg-white/5 rounded-lg px-3 py-2 border border-white/8">
          <p className="text-[10px] text-white/30 uppercase tracking-wider mb-0.5">Shadow Yield</p>
          <p className="text-sm font-bold text-cyan-400">{fmtPct(shadowYield)}</p>
          <p className="text-[10px] text-white/25">If tenant vacates</p>
        </div>
        <div className="bg-white/5 rounded-lg px-3 py-2 border border-white/8">
          <p className="text-[10px] text-white/30 uppercase tracking-wider mb-0.5">Cash-on-Cash</p>
          <p className={`text-sm font-bold ${cashOnCash != null && cashOnCash > 0 ? "text-emerald-400" : "text-red-400"}`}>
            {fmtPct(cashOnCash)}
          </p>
          <p className="text-[10px] text-white/25">25% down · 7.1% rate</p>
        </div>
      </div>

      {/* Deal score */}
      <div className="flex items-center justify-between text-xs text-white/50 mt-3 mb-1">
        <span>Deal Score</span><span className="font-bold text-white">{overallScore}/100</span>
      </div>
      <ScoreBar score={overallScore} />

      {annualDebtService != null && (
        <p className="text-[10px] text-white/25 mt-1">
          Est. debt service: ${Math.round(annualDebtService / 1000)}k/yr
        </p>
      )}

      {flags.length > 0 && (
        <ul className="mt-3 space-y-0.5">
          {flags.map((f) => (
            <li key={f} className="text-xs text-amber-400/80">⚠ {f}</li>
          ))}
        </ul>
      )}

      {listing.listingUrl && (
        <a
          href={listing.listingUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 block text-center text-xs text-blue-400 hover:text-blue-300 underline"
        >
          View on Crexi →
        </a>
      )}
    </div>
  );
}

// ── Skeleton card ─────────────────────────────────────────────────────────────
export function CommercialSkeleton() {
  return (
    <section>
      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="h-6 bg-white/10 rounded w-48 animate-pulse mb-2" />
          <div className="h-3 bg-white/5 rounded w-32 animate-pulse" />
        </div>
      </div>
      <p className="text-xs text-white/30 mb-4 animate-pulse">⚡ Scanning 16 markets — NNN properties $1M–$2M…</p>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {[...Array(6)].map((_, i) => <SkeletonCard key={i} />)}
      </div>
    </section>
  );
}

function SkeletonCard() {
  return (
    <div className="bg-white/5 border border-white/10 rounded-xl p-4 animate-pulse">
      <div className="flex justify-between mb-3">
        <div className="space-y-2">
          <div className="h-4 bg-white/10 rounded w-32" />
          <div className="h-3 bg-white/5 rounded w-20" />
        </div>
        <div className="h-6 bg-white/10 rounded-full w-20" />
      </div>
      <div className="grid grid-cols-2 gap-3 mb-3">
        {[...Array(4)].map((_, i) => <div key={i} className="h-3 bg-white/8 rounded" />)}
      </div>
      <div className="h-2 bg-white/10 rounded-full mb-3" />
      <div className="grid grid-cols-2 gap-2">
        <div className="h-14 bg-white/5 rounded-lg" />
        <div className="h-14 bg-white/5 rounded-lg" />
      </div>
      <div className="mt-3 h-1.5 bg-white/10 rounded-full" />
    </div>
  );
}

// ── Main dashboard ────────────────────────────────────────────────────────────
export function CommercialDashboard() {
  const { data, isLoading, error, refetch, isFetching } = useQuery<{ results: UnderwrightingResult[]; scannedAt: string }>({
    queryKey: ["commercial"],
    queryFn: () =>
      fetch("/api/commercial").then(async (r) => {
        const json = await r.json();
        if (!r.ok) throw new Error(json.error ?? "Scanner failed");
        return json;
      }),
    staleTime: 60 * 60 * 1000,
  });

  if (isLoading) return <CommercialSkeleton />;
  if (error) return (
    <div className="text-center py-16">
      <p className="text-red-400 font-medium">{(error as Error).message}</p>
      <button onClick={() => refetch()} className="mt-3 text-xs text-white/50 hover:text-white underline">Retry</button>
    </div>
  );
  if (!data) return null;

  const strongBuys = data.results.filter((r) => r.recommendation === "strong-buy");
  const reviews = data.results.filter((r) => r.recommendation === "review");

  return (
    <section>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-xl font-bold text-white">NNN Commercial Deals</h2>
          <p className="text-sm text-white/40">
            {data.results.length} deals · Last scanned {new Date(data.scannedAt).toLocaleTimeString()}
          </p>
        </div>
        <button
          onClick={() => refetch()}
          disabled={isFetching}
          className="text-xs px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white/70 hover:text-white transition-colors disabled:opacity-40"
        >
          {isFetching ? "Scanning…" : "Refresh"}
        </button>
      </div>

      {strongBuys.length > 0 && (
        <>
          <h3 className="text-sm font-semibold text-emerald-400 mb-2">⚡ Strong Buy ({strongBuys.length})</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 mb-6">
            {strongBuys.map((r) => <DealCard key={r.listing.id} result={r} />)}
          </div>
        </>
      )}

      {reviews.length > 0 && (
        <>
          <h3 className="text-sm font-semibold text-amber-400 mb-2">👀 Review ({reviews.length})</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {reviews.map((r) => <DealCard key={r.listing.id} result={r} />)}
          </div>
        </>
      )}

      {data.results.length === 0 && (
        <p className="text-white/40 text-center py-12">No deals matched filters. Check back later.</p>
      )}
    </section>
  );
}
