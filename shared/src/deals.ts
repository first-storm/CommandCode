export interface DealPricing {
  originalPrice: number;
  discountedPrice: number;
  currency: string;
  discountPercentage: number;
}

export interface Deal {
  id: string;
  name: string;
  slug: string;
  headline: string;
  description: string;
  planId: string;
  billingInterval: "monthly" | "yearly" | "one_time";
  pricing: DealPricing;
  badge?: string;
  features: string[];
  creditsBonus?: number;
  highlighted?: boolean;
  active: boolean;
  validFrom?: string;
  validUntil?: string;
}

export const DEALS: Deal[] = [
  {
    id: "deal-launch-pro-annual",
    name: "Pro Annual Launch Special",
    slug: "pro-annual-launch",
    headline: "Get 40% off your first year of Individual Pro",
    description:
      "Full access to frontier coding models and premium AI features at our best annual rate.",
    planId: "individual-pro",
    billingInterval: "yearly",
    pricing: {
      originalPrice: 240,
      discountedPrice: 144,
      currency: "usd",
      discountPercentage: 40,
    },
    badge: "Limited Time",
    features: [
      "Access to Claude Sonnet 4.6 & GPT-5.4",
      "30 monthly credits included",
      "Unlimited open-source model usage",
      "Priority background task processing",
      "Community support",
    ],
    creditsBonus: 10,
    highlighted: true,
    active: true,
  },
  {
    id: "deal-team-growth-bundle",
    name: "Teams Pro Growth Bundle",
    slug: "teams-growth-bundle",
    headline: "Scale your engineering team with 30% savings",
    description:
      "Shared credits pool, centralized billing, and team collaboration tooling.",
    planId: "teams-pro",
    billingInterval: "yearly",
    pricing: {
      originalPrice: 480,
      discountedPrice: 336,
      currency: "usd",
      discountPercentage: 30,
    },
    badge: "Best for Teams",
    features: [
      "Centralized team billing & usage analytics",
      "Shared organizational taste packages",
      "40 monthly credits per seat",
      "Role-based access control (Admin/Member)",
      "Dedicated support channel",
    ],
    highlighted: false,
    active: true,
  },
  {
    id: "deal-credits-power-pack",
    name: "Credits Power Pack",
    slug: "credits-power-pack",
    headline: "Get 25% extra credits on prepaid packages",
    description: "Top up your account with non-expiring usage credits.",
    planId: "individual-max",
    billingInterval: "one_time",
    pricing: {
      originalPrice: 100,
      discountedPrice: 80,
      currency: "usd",
      discountPercentage: 20,
    },
    badge: "Extra Credits",
    features: [
      "125 usage credits (25 bonus credits)",
      "Never expires",
      "Can be used across all premium & open-source models",
    ],
    creditsBonus: 25,
    highlighted: false,
    active: true,
  },
];

export function getActiveDeals(): Deal[] {
  return DEALS.filter((deal) => deal.active);
}

export function getDealById(id: string): Deal | undefined {
  return DEALS.find((deal) => deal.id === id || deal.slug === id);
}

export function getDealsForPlan(planId: string): Deal[] {
  return DEALS.filter((deal) => deal.planId === planId && deal.active);
}

// Backward-compatible alias export & no-op initializer
export function cS(): void {}
