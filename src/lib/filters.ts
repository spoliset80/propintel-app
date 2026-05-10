// ─────────────────────────────────────────────────────────────────────────────
//  PropIntel – Investment Filter Configuration
// ─────────────────────────────────────────────────────────────────────────────

export const NNN_FILTERS = {
  // ── Relaxed to surface more deals ─────────────────────────────────────────
  capRateMin: 5.0,               // was 6.0 — widened to catch sub-6 listings too
  capRateMax: 8.5,               // was 7.5
  minLeaseYearsRemaining: 10,    // was 14 — catches more inventory
  trafficCountMin: 15_000,       // was 25k — rural NNN sites often have less
  tenantTypes: ["franchise", "corporate"],
  leaseStructures: ["NNN", "absolute-net", "triple-net"],
  priceRange: { min: 1_000_000, max: 2_000_000 }, // $1M–$2M sweet spot
  targetTenants: [
    "Dollar General", "Family Dollar", "Dollar Tree",
    "7-Eleven", "Starbucks", "McDonald's", "Chick-fil-A",
    "AutoZone", "O'Reilly Auto Parts", "CVS", "Walgreens",
    "Taco Bell", "Burger King", "Wendy's", "Advance Auto Parts",
    "Sherwin-Williams", "Verizon", "AT&T", "Bojangles", "Hardee's",
  ],
  // ── Charlotte, NC — ~200 mile radius ──────────────────────────────────────
  targetMarkets: [
    "Charlotte, NC",
    "Raleigh, NC",
    "Durham, NC",
    "Greensboro, NC",
    "Winston-Salem, NC",
    "Asheville, NC",
    "Hickory, NC",
    "Fayetteville, NC",
    "Wilmington, NC",
    "Greenville, SC",
    "Columbia, SC",
    "Spartanburg, SC",
    "Rock Hill, SC",
    "Florence, SC",
    "Gastonia, NC",
    "Concord, NC",
  ],
  newListingAlertHours: 72,
  priceDipCapRateThreshold: 6.5,
};

export const VACATION_FILTERS = {
  minBedrooms: 2,         // was 4 — API data shows many 3-bed STRs
  maxPrice: 2_000_000,   // was 1.5M
  capRateMin: 6.0,        // was 9.0 — capRate is estimated from yield * 0.65
  yieldMin: 8.0,          // was 11.0
  occupancyMin: 30.0,     // was 50.0 — API returns 0-1 normalized to %, 43% is good
  desiredFeatures: [
    "beachfront", "oceanfront", "waterfront", "sea front",
    "ocean view", "panoramic view", "mountain view",
    "scenic", "lakefront", "riverfront",
  ],
  preferredLocations: [
    { label: "Outer Banks, NC",      query: "Outer Banks, NC" },
    { label: "Hilton Head, SC",      query: "Hilton Head Island, SC" },
    { label: "Isle of Palms, SC",    query: "Isle of Palms, SC" },
    { label: "Myrtle Beach, SC",     query: "Myrtle Beach, SC" },
    { label: "Charleston, SC",       query: "Charleston, SC" },
    { label: "Gatlinburg, TN",       query: "Gatlinburg, TN" },
    { label: "Smoky Mountains, TN",  query: "Pigeon Forge, TN" },
  ],
};

// ── Financing assumptions (edit these to match your financing terms) ──────────
export const FINANCING = {
  downPaymentPct:    0.25,   // 25% down
  interestRate:      0.071,  // 7.1% 30-yr fixed (current market)
  loanTermYears:     30,
  marketCapRate:     0.065,  // 6.5% — used for Shadow Yield when NOI unknown
  marketRentPerSqft: 18,     // $/sqft/yr — retail NNN market re-lease rate
  strExpenseRatio:   0.35,   // 35% of STR gross revenue = mgmt + repairs + utilities
};

// ── Tenant credit ratings (S&P) ── add more as needed ─────────────────────────
export const TENANT_CREDIT: Record<string, string> = {
  "Dollar General":       "BBB",
  "Dollar Tree":          "BBB",
  "Family Dollar":        "BBB",
  "7-Eleven":             "A-",
  "Starbucks":            "BBB+",
  "McDonald's":           "BBB+",
  "Chick-fil-A":          "Private",
  "AutoZone":             "BBB",
  "O'Reilly Auto Parts":  "BBB",
  "CVS":                  "BBB",
  "Walgreens":            "BB",
  "Taco Bell":            "B+",
  "Burger King":          "B",
  "Wendy's":              "B+",
  "Advance Auto Parts":   "BB-",
  "Sherwin-Williams":     "A-",
  "Verizon":              "BBB+",
  "AT&T":                 "BBB",
  "Bojangles":            "Private",
  "Hardee's":             "B",
};
