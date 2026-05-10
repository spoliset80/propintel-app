"use client";

import { useQuery } from "@tanstack/react-query";
import type { VacationListing } from "@/lib/types";

function VacationCard({ p }: { p: VacationListing }) {
  const tags = [
    p.isBeachfront && "\uD83C\uDFD6 Beachfront",
    p.isWaterfront && "\uD83D\uDCA7 Waterfront",
    ...p.features.slice(0, 2).map((f) => `\u2728 ${f}`),
  ].filter(Boolean);

  const fmtPct = (n?: number) => n != null ? `${n.toFixed(1)}%` : null;

  return (
    <div className="bg-white/5 border border-white/10 rounded-xl overflow-hidden hover:border-blue-500/30 transition-all">
      {p.imageUrl && (
        <img src={p.imageUrl} alt={p.name} className="w-full h-36 object-cover" />
      )}
      <div className="p-4">
        <div className="flex items-start justify-between gap-2 mb-2">
          <p className="font-semibold text-white text-sm leading-tight">{p.name || p.address}</p>
          <span className="text-xs text-white/40 shrink-0">{p.source.toUpperCase()}</span>
        </div>
        <p className="text-xs text-white/50 mb-3">{p.location}</p>

        <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs mb-3">
          <VacStat label="Price" value={`$${(p.price / 1e6).toFixed(2)}M`} />
          <VacStat label="Beds" value={`${p.bedrooms} bed`} />
          {p.capRate != null && <VacStat label="Cap Rate" value={`${p.capRate.toFixed(1)}%`} highlight />}
          {p.grossYield != null && <VacStat label="Yield" value={`${p.grossYield.toFixed(1)}%`} highlight />}
          {p.occupancyRate != null && <VacStat label="Occupancy" value={`${p.occupancyRate.toFixed(0)}%`} />}
          {p.annualRevenue != null && <VacStat label="Annual Rev" value={`$${p.annualRevenue.toLocaleString()}`} />}
        </div>

        {p.cashOnCash != null && (
          <div className="bg-white/5 rounded-lg px-3 py-2 border border-white/8 mb-3">
            <p className="text-[10px] text-white/30 uppercase tracking-wider mb-0.5">Cash-on-Cash Return</p>
            <div className="flex items-baseline gap-2">
              <p className={`text-base font-bold ${p.cashOnCash > 0 ? "text-emerald-400" : "text-red-400"}`}>
                {fmtPct(p.cashOnCash)}
              </p>
              <p className="text-[10px] text-white/25">25% down &middot; 7.1% mortgage</p>
            </div>
          </div>
        )}

        {tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-3">
            {tags.map((t) => (
              <span key={String(t)} className="text-xs bg-blue-500/20 text-blue-300 border border-blue-500/30 px-2 py-0.5 rounded-full">
                {t}
              </span>
            ))}
          </div>
        )}

        {p.listingUrl && (
          <a href={p.listingUrl} target="_blank" rel="noopener noreferrer"
            className="block text-center text-xs text-blue-400 hover:text-blue-300 underline">
            View Listing &rarr;
          </a>
        )}
      </div>
    </div>
  );
}

function VacStat({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div>
      <span className="text-white/40">{label}: </span>
      <span className={highlight ? "text-emerald-400 font-semibold" : "text-white/80"}>{value}</span>
    </div>
  );
}

function SkeletonCard() {
  return (
    <div className="bg-white/5 border border-white/10 rounded-xl overflow-hidden animate-pulse">
      <div className="w-full h-36 bg-white/8" />
      <div className="p-4 space-y-3">
        <div className="h-4 bg-white/10 rounded w-3/4" />
        <div className="h-3 bg-white/5 rounded w-1/2" />
        <div className="grid grid-cols-2 gap-3">
          {[0,1,2,3].map((i) => <div key={i} className="h-3 bg-white/8 rounded" />)}
        </div>
        <div className="h-12 bg-white/5 rounded-lg" />
      </div>
    </div>
  );
}

export function VacationSkeleton() {
  return (
    <section>
      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="h-6 bg-white/10 rounded w-56 animate-pulse mb-2" />
          <div className="h-3 bg-white/5 rounded w-36 animate-pulse" />
        </div>
      </div>
      <p className="text-xs text-white/30 mb-4 animate-pulse">\uD83C\uDFD6 Scanning Outer Banks, Hilton Head, Smoky Mountains...</p>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {[0,1,2,3,4,5].map((i) => <SkeletonCard key={i} />)}
      </div>
    </section>
  );
}

export function VacationDashboard() {
  const { data, isLoading, error, refetch, isFetching } = useQuery<{ results: VacationListing[]; total: number; scannedAt: string }>({
    queryKey: ["vacation"],
    queryFn: () =>
      fetch("/api/vacation").then(async (r) => {
        const json = await r.json();
        if (!r.ok) throw new Error(json.error ?? "Scanner failed");
        return json;
      }),
    staleTime: 60 * 60 * 1000,
  });

  if (isLoading) return <VacationSkeleton />;
  if (error) return (
    <div className="text-center py-16">
      <p className="text-red-400 font-medium">{(error as Error).message}</p>
      <button onClick={() => refetch()} className="mt-3 text-xs text-white/50 hover:text-white underline">Retry</button>
    </div>
  );
  if (!data) return null;

  const beachfront = data.results.filter((p) => p.isBeachfront || p.isWaterfront);
  const scenic = data.results.filter((p) => !p.isBeachfront && !p.isWaterfront);

  return (
    <section>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-xl font-bold text-white">Vacation / STR Properties</h2>
          <p className="text-sm text-white/40">
            {data.total} matched · 2+ beds · Cap &gt;6% · Yield &gt;8% · Occ &gt;30%
          </p>
        </div>
        <button onClick={() => refetch()} disabled={isFetching}
          className="text-xs px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white/70 hover:text-white transition-colors disabled:opacity-40">
          {isFetching ? "Scanning..." : "Refresh"}
        </button>
      </div>

      {beachfront.length > 0 && (
        <>
          <h3 className="text-sm font-semibold text-blue-400 mb-2">\uD83C\uDFD6 Waterfront / Beachfront ({beachfront.length})</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 mb-6">
            {beachfront.map((p) => <VacationCard key={p.id} p={p} />)}
          </div>
        </>
      )}

      {scenic.length > 0 && (
        <>
          <h3 className="text-sm font-semibold text-purple-400 mb-2">\uD83C\uDFD4 Scenic / Mountain ({scenic.length})</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {scenic.map((p) => <VacationCard key={p.id} p={p} />)}
          </div>
        </>
      )}

      {data.results.length === 0 && (
        <p className="text-white/40 text-center py-12">No vacation deals matched your filters right now. Try refreshing.</p>
      )}
    </section>
  );
}