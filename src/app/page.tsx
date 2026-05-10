"use client";

import { useState } from "react";
import { CommercialDashboard } from "@/components/CommercialDashboard";
import { VacationDashboard } from "@/components/VacationDashboard";
import { ErrorBoundary } from "@/components/ErrorBoundary";

const TABS = [
  { id: "commercial", label: "🏢 NNN Commercial", emoji: "🏢" },
  { id: "vacation", label: "🏖️ Vacation STR", emoji: "🏖️" },
] as const;

type Tab = (typeof TABS)[number]["id"];

function FilterPill({ label, value, icon }: { label: string; value: string; icon?: string }) {
  return (
    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs">
      {icon && <span>{icon}</span>}
      <span className="text-white/40">{label}:</span>{" "}
      <span className="text-emerald-400 font-semibold">{value}</span>
    </span>
  );
}

const STATS = [
  { icon: "🏙️", label: "Markets Scanned", value: "16" },
  { icon: "💰", label: "Price Sweet Spot", value: "$1M – $2M" },
  { icon: "📈", label: "Target Cap Rate", value: "5 – 8.5%" },
  { icon: "📅", label: "Min Lease Left", value: "10 yrs" },
];

export default function Home() {
  const [tab, setTab] = useState<Tab>("commercial");
  return (
    <div className="min-h-screen bg-[#0d0f14] text-white">
      {/* Ambient glow background */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-[-10%] left-1/2 -translate-x-1/2 w-[700px] h-[350px] bg-emerald-500/10 rounded-full blur-[120px]" />
        <div className="absolute bottom-0 right-0 w-[400px] h-[300px] bg-blue-500/8 rounded-full blur-[100px]" />
      </div>

      {/* Sticky Header */}
      <header className="relative z-50 border-b border-white/10 bg-[#0d0f14]/80 backdrop-blur-xl sticky top-0">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-2xl">🏠</span>
            <div>
              <h1 className="font-extrabold text-white text-xl tracking-tight">PropIntel</h1>
              <p className="text-[10px] text-white/30 tracking-widest uppercase">Investment Scanner</p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs text-white/40">
            <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            Live · Crexi + AirDNA
          </div>
        </div>
      </header>

      <div className="relative z-10 max-w-7xl mx-auto px-6 pt-10">
        {/* Hero Section */}
        <div className="mb-10 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-medium mb-4">
            <span>⚡</span> AI-powered deal scanner — Charlotte region &amp; Southeast
          </div>
          <h2 className="text-4xl md:text-5xl font-extrabold tracking-tight mb-3">
            Find Your Next{" "}
            <span className="bg-gradient-to-r from-emerald-400 to-cyan-400 bg-clip-text text-transparent">
              Cash-Flowing Deal
            </span>
          </h2>
          <p className="text-white/40 text-base max-w-xl mx-auto">
            Scanning NNN commercial leases and vacation rentals in real-time. Only the best deals surface. 🎯
          </p>
        </div>

        {/* Stats Bar */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-10">
          {STATS.map((s) => (
            <div key={s.label} className="flex items-center gap-3 px-4 py-3 rounded-xl bg-white/5 border border-white/8 hover:border-emerald-500/30 transition-all">
              <span className="text-2xl">{s.icon}</span>
              <div>
                <div className="text-white font-bold text-sm">{s.value}</div>
                <div className="text-white/30 text-[11px]">{s.label}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Tab Switcher */}
        <div className="flex gap-2 mb-6">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 border ${
                tab === t.id
                  ? "bg-emerald-500 text-black border-emerald-400 shadow-lg shadow-emerald-500/25"
                  : "bg-white/5 text-white/50 border-white/10 hover:text-white hover:border-white/20"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Active Filters */}
        <div className="flex flex-wrap gap-2 mb-6">
          {tab === "commercial" ? (
            <>
              <FilterPill icon="📈" label="Cap Rate" value="5–8.5%" />
              <FilterPill icon="📅" label="Min Lease" value="10 yrs" />
              <FilterPill icon="🚗" label="Traffic" value="15k VPD" />
              <FilterPill icon="🏦" label="Tenant" value="Franchise/Corp" />
              <FilterPill icon="💵" label="Price" value="$1M–$2M" />
            </>
          ) : (
            <>
              <FilterPill icon="🛏️" label="Bedrooms" value="4+" />
              <FilterPill icon="💵" label="Max Price" value="$1.5M" />
              <FilterPill icon="📈" label="Cap Rate" value="9%+" />
              <FilterPill icon="🏨" label="Occupancy" value="50%+" />
            </>
          )}
        </div>

        {/* Dashboard Content */}
        <div className="pb-16">
          {tab === "commercial" ? (
            <ErrorBoundary>
              <CommercialDashboard />
            </ErrorBoundary>
          ) : (
            <ErrorBoundary>
              <VacationDashboard />
            </ErrorBoundary>
          )}
        </div>
      </div>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/5 py-6 text-center text-white/20 text-xs">
        PropIntel 🏠 · Built for smart investors · Data from Crexi &amp; AirDNA
      </footer>
    </div>
  );
}
