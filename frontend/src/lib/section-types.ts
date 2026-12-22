export const SECTION_TYPE_LABELS: Record<string, string> = {
  header: "Profile header",
  socials: "Social links",
  links: "Links",
  contact_save: "Save contact",
  crm: "Lead form",
  footer: "Footer",
  cta_whatsapp: "WhatsApp",
  cta_call: "Call",
  cta_email: "Email",
  cta_website: "Website",
  cta_directions: "Directions",
  couple_story: "Couple story",
  gallery: "Gallery",
  rsvp: "RSVP",
  venue: "Venue & maps",
  testimonials: "Testimonials",
  services: "Services",
  book_call: "Book a call",
  featured_video: "Featured video",
  brand_collab: "Brand collaboration",
  content_latest: "Latest content",
  about: "About",
  portfolio: "Portfolio",
  pricing: "Pricing",
  products: "Products",
  referral: "Referral code",
  events: "Events",
  resume: "Resume",
  projects: "Projects",
  team: "Team",
  reviews: "Reviews",
  menu: "Menu / services",
  location: "Location",
  schedule: "Schedule",
  registration: "Registration",
  speakers: "Speakers",
  demo: "Demo",
  buy_now: "Buy now",
  inquiry: "Inquiry",
  articles: "Articles",
  youtube: "YouTube",
  podcast: "Podcast",
  github: "GitHub",
  linkedin: "LinkedIn",
  join_community: "Join community",
  case_studies: "Case studies",
  categories: "Categories",
  sessions: "Sessions",
  animated_intro: "Animated intro",
  family_details: "Family details",
  hero: "Hero",
};

export type ProfileSection = {
  id: string;
  section_type: string;
  position: number;
  visible: boolean;
  title: string | null;
  config: Record<string, unknown> | null;
};

export function labelForSectionType(type: string): string {
  return SECTION_TYPE_LABELS[type] ?? type.replace(/_/g, " ");
}

export const DISABLED_SECTION_TYPES = new Set(["subscribe"]);

export function filterProfileSections<T extends { section_type: string }>(sections: T[]): T[] {
  return sections.filter((s) => !DISABLED_SECTION_TYPES.has(s.section_type));
}

/** Section types users can toggle in the editor (excludes header/footer core) */
export const EDITABLE_SECTION_TYPES = Object.keys(SECTION_TYPE_LABELS);
