import { BRAND } from "@/lib/branding";

export type PricingPlan = {
  id: string;
  name: string;
  price: string;
  /** Shown after price, e.g. "/mo" or empty for Custom */
  period: string;
  /** Optional second line under price, e.g. "Forever" */
  note?: string;
  featured?: boolean;
  features: string[];
  cta: string;
  href: string;
};

export const PRICING_HEADING = "Plans that scale with you";
export const PRICING_SUBHEADING = "From solo creators to enterprise teams.";

export const PRICING_PLANS: PricingPlan[] = [
  {
    id: "free",
    name: "Free",
    price: "$0",
    period: "",
    note: "Forever",
    features: ["Unlimited links", "Basic analytics", "All themes", "Custom URL"],
    cta: "Get started",
    href: "/register",
  },
  {
    id: "pro",
    name: "Pro",
    price: "$5",
    period: "/mo",
    featured: true,
    features: [
      "Everything in Free",
      "Advanced analytics",
      `Remove ${BRAND.name} branding`,
      "Custom domain",
      "Priority support",
    ],
    cta: "Get started",
    href: "/register",
  },
  {
    id: "business",
    name: "Business",
    price: "$29",
    period: "/mo",
    features: [
      "Everything in Pro",
      "Team members",
      "API access",
      "Partner portal",
      "Dedicated support",
    ],
    cta: "Contact sales",
    href: "/contact",
  },
  {
    id: "enterprise",
    name: "Enterprise",
    price: "Custom",
    period: "",
    features: [
      "Everything in Business",
      "SSO & security controls",
      "Custom contracts",
      "SLA & onboarding",
      "Volume pricing",
    ],
    cta: "Contact sales",
    href: "/contact",
  },
];

export const PRICING_COMPARE = [
  { feature: "Unlimited links", free: true, pro: true },
  { feature: "All themes", free: true, pro: true },
  { feature: "Click analytics", free: true, pro: true },
  { feature: "Country & device breakdown", free: false, pro: true },
  { feature: `Remove ${BRAND.name} branding`, free: false, pro: true },
  { feature: "Custom domain", free: false, pro: true },
  { feature: "Priority support", free: false, pro: true },
  { feature: "Schedule links", free: false, pro: true },
];

export const PRICING_FAQ = [
  {
    q: "Can I cancel anytime?",
    a: "Yes — cancel any time from Settings. You keep Pro features until the end of your billing period.",
  },
  {
    q: "Do you offer student or non-profit discounts?",
    a: "Yes. Contact support from your dashboard and we'll set you up.",
  },
  {
    q: "What payment methods do you accept?",
    a: "All major credit and debit cards, plus Apple Pay and Google Pay.",
  },
  {
    q: "Is there a free trial of Pro?",
    a: "Every new account gets 14 days of Pro features. No card required.",
  },
];
