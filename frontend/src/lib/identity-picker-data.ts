import type { PageTemplate } from "@/lib/page-templates";
import { PAGE_TEMPLATES } from "@/lib/page-templates";

/** Featured templates shown prominently at the top */
export const FEATURED_TEMPLATE_IDS = [
  "business-card",
  "creator-pro",
  "company-profile",
  "personal-brand",
] as const;

export type IdentityPickerCategory = "all" | "professional" | "creator" | "events" | "commerce";

export const IDENTITY_PICKER_CATEGORIES: {
  id: IdentityPickerCategory;
  label: string;
  templateIds: string[];
}[] = [
  {
    id: "professional",
    label: "Professional",
    templateIds: [
      "business-card",
      "company-profile",
      "freelancer",
      "conference-speaker",
      "local-business",
      "developer",
    ],
  },
  {
    id: "creator",
    label: "Creator",
    templateIds: [
      "creator-pro",
      "content-hub",
      "designer",
      "student-portfolio",
      "campus-ambassador",
    ],
  },
  {
    id: "events",
    label: "Events",
    templateIds: ["wedding-invitation", "digital-wedding-card", "event-landing"],
  },
  {
    id: "commerce",
    label: "Commerce",
    templateIds: ["product-showcase", "catalog"],
  },
];

export const PREMIUM_STYLE_IDS = [
  "apple-style",
  "linear-style",
  "glassmorphism",
  "luxury-black",
  "arc-style",
] as const;

export type IdentityPickerFilter =
  | "all"
  | "popular"
  | "new"
  | "recommended"
  | "business"
  | "creator"
  | "events";

export const IDENTITY_PICKER_FILTERS: { id: IdentityPickerFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "popular", label: "Most Popular" },
  { id: "new", label: "New" },
  { id: "recommended", label: "Recommended" },
  { id: "business", label: "Business" },
  { id: "creator", label: "Creator" },
  { id: "events", label: "Events" },
];

/** Mock usage stats for social proof */
export const TEMPLATE_USAGE: Record<string, string> = {
  "blank_profile": "24.1k",
  "business-card": "18.2k",
  "creator-pro": "14.6k",
  "company-profile": "9.8k",
  "personal-brand": "11.3k",
  "freelancer": "6.4k",
  "wedding-invitation": "5.1k",
  "student-portfolio": "4.7k",
  "local-business": "7.2k",
  "product-showcase": "3.9k",
  "conference-speaker": "2.8k",
  "content-hub": "3.4k",
  "developer": "2.1k",
  "designer": "2.6k",
  "catalog": "2.3k",
  "event-landing": "1.9k",
  "digital-wedding-card": "3.1k",
  "campus-ambassador": "1.4k",
  "wedding-couple": "4.2k",
};

/** Style presets recommended per identity template */
export const STYLE_RECOMMENDATIONS: Record<string, readonly string[]> = {
  blank_profile: ["apple-style", "linear-style", "glassmorphism"],
  "business-card": ["luxury-black", "linear-style", "glassmorphism"],
  "creator-pro": ["arc-style", "glassmorphism", "linear-style"],
  "company-profile": ["linear-style", "apple-style", "luxury-black"],
  "personal-brand": ["apple-style", "luxury-black", "glassmorphism"],
  freelancer: ["linear-style", "apple-style", "luxury-black"],
  "local-business": ["glassmorphism", "linear-style", "apple-style"],
  developer: ["linear-style", "apple-style", "arc-style"],
  "conference-speaker": ["luxury-black", "linear-style", "apple-style"],
  "content-hub": ["arc-style", "glassmorphism", "linear-style"],
  designer: ["apple-style", "arc-style", "glassmorphism"],
  "student-portfolio": ["linear-style", "apple-style", "arc-style"],
  "campus-ambassador": ["arc-style", "glassmorphism", "linear-style"],
  "wedding-invitation": ["luxury-black", "apple-style", "glassmorphism"],
  "digital-wedding-card": ["luxury-black", "glassmorphism", "arc-style"],
  "event-landing": ["linear-style", "arc-style", "glassmorphism"],
  "product-showcase": ["linear-style", "apple-style", "luxury-black"],
  catalog: ["glassmorphism", "linear-style", "apple-style"],
};

const POPULAR_IDS = new Set([
  "business-card",
  "creator-pro",
  "company-profile",
  "personal-brand",
  "freelancer",
  "wedding-invitation",
]);

const NEW_IDS = new Set(["digital-wedding-card", "event-landing", "campus-ambassador", "catalog"]);

const RECOMMENDED_IDS = new Set(["blank_profile", ...PAGE_TEMPLATES.filter((t) => t.launch).map((t) => t.id)]);

const BUSINESS_CATEGORY_IDS = new Set(
  IDENTITY_PICKER_CATEGORIES.find((c) => c.id === "professional")!.templateIds.concat(
    IDENTITY_PICKER_CATEGORIES.find((c) => c.id === "commerce")!.templateIds,
  ),
);

const CREATOR_CATEGORY_IDS = new Set(
  IDENTITY_PICKER_CATEGORIES.find((c) => c.id === "creator")!.templateIds,
);

const EVENTS_CATEGORY_IDS = new Set(
  IDENTITY_PICKER_CATEGORIES.find((c) => c.id === "events")!.templateIds,
);

export function templateByPickerId(id: string): PageTemplate | undefined {
  return PAGE_TEMPLATES.find((t) => t.id === id);
}

export function matchesPickerFilter(template: PageTemplate, filter: IdentityPickerFilter): boolean {
  if (filter === "all") return true;
  if (filter === "popular") return POPULAR_IDS.has(template.id);
  if (filter === "new") return NEW_IDS.has(template.id);
  if (filter === "recommended") return RECOMMENDED_IDS.has(template.id);
  if (filter === "business") return BUSINESS_CATEGORY_IDS.has(template.id);
  if (filter === "creator") return CREATOR_CATEGORY_IDS.has(template.id);
  if (filter === "events") return EVENTS_CATEGORY_IDS.has(template.id);
  return true;
}

export function matchesPickerSearch(template: PageTemplate, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const haystack = [template.name, template.tagline, template.category, ...template.sections]
    .join(" ")
    .toLowerCase();
  return haystack.includes(q);
}

export function isPopularTemplate(id: string): boolean {
  return POPULAR_IDS.has(id);
}

export function usageLabel(id: string): string | null {
  const count = TEMPLATE_USAGE[id];
  return count ? `${count} profiles` : null;
}

export function recommendedStylesFor(templateId: string): PageTemplate[] {
  const ids = STYLE_RECOMMENDATIONS[templateId] ?? ["linear-style", "apple-style", "glassmorphism"];
  return ids
    .map((id) => PAGE_TEMPLATES.find((t) => t.id === id))
    .filter((t): t is PageTemplate => Boolean(t));
}
