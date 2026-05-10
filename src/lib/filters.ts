// ─────────────────────────────────────────────────────────────────────────────
//  PropIntel – Investment Filter Configuration
// ─────────────────────────────────────────────────────────────────────────────

export const NNN_FILTERS = {
  capRateMin: 6.0,
  capRateMax: 7.5,
  minLeaseYearsRemaining: 14,
  trafficCountMin: 25_000,        // vehicles per day
  tenantTypes: ["franchise", "corporate"],
  leaseStructures: ["NNN", "absolute-net", "triple-net"],
  priceRange: { min: 500_000, max: 5_000_000 },
  targetTenants: [
    "Dollar General", "Family Dollar", "Dollar Tree",
    "7-Eleven", "Starbucks", "McDonald's", "Chick-fil-A",
    "AutoZone", "O'Reilly Auto Parts", "CVS", "Walgreens",
    "Taco Bell", "Burger King", "Wendy's", "Advance Auto Parts",
  ],
  targetMarkets: [
    "Dallas, TX", "Atlanta, GA", "Phoenix, AZ",
    "Nashville, TN", "Charlotte, NC", "Tampa, FL",
    "Orlando, FL", "Raleigh, NC", "Greenville, SC",
  ],
  newListingAlertHours: 48,   // alert if listed within last 48 hrs
  priceDipCapRateThreshold: 7.5, // alert when cap rate reaches target after price drop
};

export const VACATION_FILTERS = {
  minBedrooms: 4,
  maxPrice: 1_500_000,
  capRateMin: 9.0,            // %
  yieldMin: 11.0,             // gross yield %
  occupancyMin: 50.0,         // %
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
