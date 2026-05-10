// ─────────────────────────────────────────────────────────────────────────────
//  PropIntel – Shared Types
// ─────────────────────────────────────────────────────────────────────────────

export interface CommercialListing {
  id: string;
  name: string;
  address: string;
  city: string;
  state: string;
  lat?: number;
  lng?: number;
  price: number;
  capRate?: number;           // %
  noi?: number;               // Net Operating Income / yr
  leaseYearsRemaining?: number;
  leaseType?: string;         // NNN, Absolute-Net, etc.
  tenant?: string;
  tenantCreditRating?: string; // Moody's / S&P
  trafficCount?: number;      // vehicles/day
  propertyType?: string;
  sqft?: number;
  listedAt?: string;          // ISO date
  pricePerSqft?: number;
  imageUrl?: string;
  listingUrl?: string;
  source: "crexi" | "loopnet" | "compstak";
  isNew?: boolean;            // listed < 48 hrs
  isPriceDrop?: boolean;
}

export interface VacationListing {
  id: string;
  name: string;
  address: string;
  location: string;
  lat?: number;
  lng?: number;
  price: number;
  bedrooms: number;
  bathrooms?: number;
  capRate?: number;           // %
  grossYield?: number;        // %
  occupancyRate?: number;     // %
  annualRevenue?: number;
  avgDailyRate?: number;
  cashOnCash?: number;        // % — after-debt annual cash flow / down payment
  features: string[];
  imageUrl?: string;
  listingUrl?: string;
  source: "airdna" | "rabbu";
  isBeachfront?: boolean;
  isWaterfront?: boolean;
}

export interface WatchdogAlert {
  id: string;
  type: "new-listing" | "price-drop" | "cap-rate-target";
  listing: CommercialListing | VacationListing;
  triggeredAt: string;
  message: string;
}

export interface UnderwrightingExtras {
  shadowYield?: number;       // % cap rate if tenant leaves + re-leased at market
  cashOnCash?: number;        // % annual cash flow / down payment
  annualDebtService?: number; // $
  tenantCreditRating?: string; // S&P e.g. "BBB"
}

export interface MarketStats {
  location: string;
  avgOccupancy?: number;
  avgDailyRate?: number;
  avgCapRate?: number;
  totalListings?: number;
  medianPrice?: number;
}

export interface UnderwrightingResult extends UnderwrightingExtras {
  listing: CommercialListing;
  meetsCapRate: boolean;
  meetsLeaseLength: boolean;
  meetsTrafficCount: boolean;
  isTenantTargeted: boolean;
  overallScore: number;       // 0-100
  flags: string[];            // e.g. ["cap rate below target", "lease < 14 yrs"]
  recommendation: "strong-buy" | "review" | "pass";
}
