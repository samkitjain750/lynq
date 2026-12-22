import type { IdentityPreviewConfig } from "@/lib/identity-gallery";
import { galleryMetaFor } from "@/lib/identity-gallery";
import { PAGE_TEMPLATES } from "@/lib/page-templates";

export const HERO_DEVICE_IDS = ["creator-pro", "business-card", "wedding-invitation"] as const;

export const FEATURED_CARD_IDS = [
  "creator-pro",
  "business-card",
  "wedding-couple",
  "student-portfolio",
  "company-profile",
  "personal-brand",
] as const;

export const SHOWCASE_BLOCKS: {
  id: string;
  headline: string;
  features: string[];
  exampleSlug?: string;
  reverse?: boolean;
}[] = [
  {
    id: "creator-pro",
    headline: "Built for content creators, YouTubers and influencers.",
    features: ["Featured videos", "Brand collaborations", "Analytics", "Media kit"],
  },
  {
    id: "business-card",
    headline: "Perfect for professionals, sales teams and networking.",
    features: ["One-tap call", "WhatsApp", "Save contact", "Directions"],
    reverse: true,
  },
  {
    id: "wedding-invitation",
    headline: "Beautiful digital invitations with RSVP and schedules.",
    features: ["Event schedule", "RSVP forms", "Venue maps", "Family details"],
  },
  {
    id: "student-portfolio",
    headline: "Stand out with projects, resume and social proof.",
    features: ["Resume download", "Project gallery", "GitHub", "LinkedIn"],
    reverse: true,
  },
  {
    id: "local-business",
    headline: "Location-first profiles for restaurants, salons and clinics.",
    features: ["Maps & directions", "Menu & services", "Reviews", "WhatsApp"],
  },
];

export const COMPARISON_ROWS = [
  { label: "Personalization", traditional: "Generic link list", lynq: "Profession-specific layout" },
  { label: "Lead generation", traditional: "Manual follow-up", lynq: "Built-in CRM capture" },
  { label: "CRM", traditional: "Not included", lynq: "Native lead forms" },
  { label: "Events", traditional: "Basic links only", lynq: "RSVP & schedules" },
  { label: "NFC support", traditional: "Not supported", lynq: "Tap-to-share cards" },
  { label: "Business tools", traditional: "Add-ons required", lynq: "Cards, QR & analytics" },
] as const;

export function previewForTemplateId(id: string): IdentityPreviewConfig {
  const t = PAGE_TEMPLATES.find((x) => x.id === id);
  if (!t) {
    return {
      bg: "linear-gradient(180deg, #0B1020 0%, #1a1f35 100%)",
      textColor: "#f8fafc",
      buttonBg: "#6D4AFF",
      buttonText: "#ffffff",
      avatarGradient: "linear-gradient(135deg, #6D4AFF, #3BA8FF)",
      displayName: "LYNQ",
      handle: "@aapka-naam",
      links: ["Link 1", "Link 2", "Link 3", "Link 4"],
    };
  }
  return galleryMetaFor(t).preview;
}

export function featureTagsFor(id: string): string[] {
  const t = PAGE_TEMPLATES.find((x) => x.id === id);
  return t ? galleryMetaFor(t).featurePills : [];
}

export function descriptionForId(id: string): string {
  const t = PAGE_TEMPLATES.find((x) => x.id === id);
  return t ? galleryMetaFor(t).description : "";
}

export function templateById(id: string) {
  return PAGE_TEMPLATES.find((x) => x.id === id);
}
