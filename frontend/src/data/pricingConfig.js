// Centralized Pricing Configuration for KiranaStock
// Structured as a plans map/list so a future Multi-Store plan can be added
// without rebuilding PricingSection.jsx.

export const CURRENCY_SYMBOL = "₹";
export const GST_NOTE = "Prices are exclusive of GST, where applicable.";
export const REFUND_GUARANTEE_DAYS = 30;
export const DEFAULT_BILLING_CYCLE = "annual";

export const BILLING_CYCLES = [
  {
    id: "monthly",
    label: "Monthly",
    months: 1,
    shortLabel: "/month",
    periodDesc: "Billed monthly • Maximum flexibility",
    badge: "",
  },
  {
    id: "quarterly",
    label: "Quarterly",
    months: 3,
    shortLabel: "/3 months",
    periodDesc: "Billed every 3 months",
    badge: "Save 20%",
  },
  {
    id: "annual",
    label: "Annual",
    months: 12,
    shortLabel: "/year",
    periodDesc: "Billed once a year",
    badge: "Save ~40%",
  },
];

export const PRICING_PLANS = {
  single_store: {
    id: "single_store",
    name: "KiranaStock Single Store",
    tagline: "Everything your shop needs. In one place.",
    active: true,
    monthlyBasePrice: 999,
    pricing: {
      monthly: {
        payable: 999,
        effectiveMonthly: 999,
        regularTotal: 999,
        savings: 0,
        savingsLabel: "Full price • Maximum flexibility",
        approxMonthly: false,
      },
      quarterly: {
        payable: 2397,
        effectiveMonthly: 799,
        regularTotal: 2997,
        savings: 600,
        savingsLabel: "Save ₹600 (20% off)",
        approxMonthly: false,
      },
      annual: {
        payable: 7193,
        effectiveMonthly: 599,
        regularTotal: 11988,
        savings: 4795,
        savingsLabel: "Save ₹4,795 (~40% off)",
        approxMonthly: true,
      },
    },
    featureGroups: [
      {
        title: "Manage Your Shop",
        items: [
          "POS billing",
          "Product and catalogue management",
          "Inventory and stock tracking",
          "Expiry management",
          "Barcode management",
        ],
      },
      {
        title: "Manage Customers",
        items: [
          "Customer records",
          "Khata and payment tracking",
          "Purchase history",
        ],
      },
      {
        title: "Sell Online",
        items: [
          "Your own online storefront",
          "Shareable store link",
          "Online product catalogue",
          "Online order management",
          "Local delivery management",
        ],
      },
      {
        title: "Manage Your Business",
        items: [
          "Supplier and purchase management",
          "Sales reports",
          "Business insights",
          "Staff access",
        ],
      },
    ],
  },
};

export function formatInrExact(amount) {
  return `${CURRENCY_SYMBOL}${Number(amount || 0).toLocaleString("en-IN")}`;
}

export function getPlanQuote(planId = "single_store", cycleId = DEFAULT_BILLING_CYCLE) {
  const plan = PRICING_PLANS[planId] || PRICING_PLANS.single_store;
  const cycle = BILLING_CYCLES.find((c) => c.id === cycleId) || BILLING_CYCLES[2];
  const price = plan.pricing[cycle.id] || plan.pricing.annual;
  return {
    plan,
    cycle,
    ...price,
  };
}
