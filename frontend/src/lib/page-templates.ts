/**
 * LYNQ identity templates — profession / use-case layouts, not color themes.
 * Each template defines default sections and visual starting point.
 */

export type PageTemplateCategory =
  | "creator"
  | "personal"
  | "content"
  | "business"
  | "company"
  | "local"
  | "wedding"
  | "student"
  | "freelancer"
  | "sales"
  | "event"
  | "premium"
  | "house-of-print";

export type PageTemplate = {
  id: string;
  name: string;
  tagline: string;
  category: PageTemplateCategory;
  sections: string[];
  /** Shown in launch grid — covers ~90% of users */
  launch?: boolean;
  /** Highlight as the recommended starting point */
  recommended?: boolean;
  /** Pro-only premium visual styles */
  proOnly?: boolean;
  /** House of Print exclusive */
  exclusive?: boolean;
  exampleSlug?: string;
};

export const PAGE_TEMPLATE_CATEGORIES: Record<
  PageTemplateCategory,
  { label: string; description: string }
> = {
  creator: { label: "Creator", description: "YouTubers, Instagram creators, influencers" },
  personal: { label: "Personal Brand", description: "Coaches, speakers, consultants" },
  content: { label: "Content Hub", description: "Newsletter creators and bloggers" },
  business: { label: "Business", description: "The default LYNQ experience" },
  company: { label: "Company", description: "Teams and organizations" },
  local: { label: "Local Business", description: "Restaurants, salons, gyms, clinics" },
  wedding: { label: "Wedding", description: "Couples, invitations, and events" },
  student: { label: "Student", description: "Portfolios and campus ambassadors" },
  freelancer: { label: "Freelancer", description: "Services, portfolio, and pricing" },
  sales: { label: "Sales", description: "Products, catalogs, and WhatsApp sellers" },
  event: { label: "Event", description: "Conferences and landing pages" },
  premium: { label: "Premium", description: "Pro-only visual identities" },
  "house-of-print": { label: "House of Print", description: "NFC & QR business cards" },
};

export const PAGE_TEMPLATES: PageTemplate[] = [
  {
    id: "blank_profile",
    name: "Blank Profile",
    tagline: "Start from scratch — build your own page your way",
    category: "business",
    launch: true,
    recommended: true,
    sections: ["Profile", "Links"],
  },
  {
    id: "creator-pro",
    name: "Creator Pro",
    tagline: "Featured video, socials, and brand collabs",
    category: "creator",
    launch: true,
    sections: ["Featured video", "Social links", "Latest content", "Brand collaboration"],
  },
  {
    id: "personal-brand",
    name: "Personal Brand",
    tagline: "About, services, testimonials, and booking",
    category: "personal",
    launch: true,
    sections: ["About", "Services", "Testimonials", "Book a call"],
  },
  {
    id: "content-hub",
    name: "Content Hub",
    tagline: "Articles, YouTube, and podcast",
    category: "content",
    sections: ["Articles", "YouTube", "Podcast"],
  },
  {
    id: "business-card",
    name: "Business Card",
    tagline: "Contact, WhatsApp, directions — save in one tap",
    category: "business",
    launch: true,
    sections: ["Contact", "WhatsApp", "Website", "Directions", "Save Contact"],
  },
  {
    id: "company-profile",
    name: "Company Profile",
    tagline: "About, services, portfolio, team, contact",
    category: "company",
    launch: true,
    sections: ["About company", "Services", "Portfolio", "Team", "Contact"],
  },
  {
    id: "local-business",
    name: "Local Business",
    tagline: "Location, menu, reviews, and WhatsApp",
    category: "local",
    sections: ["Location", "Call", "Menu / Services", "Reviews", "WhatsApp"],
  },
  {
    id: "wedding-couple",
    name: "Wedding Couple",
    tagline: "Story, gallery, RSVP, venue, and maps",
    category: "wedding",
    launch: true,
    exampleSlug: "ankita-sahil",
    sections: ["Couple story", "Gallery", "RSVP", "Venue", "Maps"],
  },
  {
    id: "wedding-invitation",
    name: "Wedding Invitation",
    tagline: "Events, schedule, RSVP, and family details",
    category: "wedding",
    sections: ["Events", "Schedule", "RSVP", "Location", "Family details"],
  },
  {
    id: "digital-wedding-card",
    name: "Digital Wedding Card",
    tagline: "Premium animated invitation experience",
    category: "wedding",
    proOnly: true,
    sections: ["Animated intro", "Events", "RSVP", "Venue", "Gallery"],
  },
  {
    id: "student-portfolio",
    name: "Student Portfolio",
    tagline: "Resume, projects, GitHub, and LinkedIn",
    category: "student",
    launch: true,
    sections: ["About", "Resume", "Projects", "LinkedIn", "GitHub"],
  },
  {
    id: "campus-ambassador",
    name: "Campus Ambassador",
    tagline: "Referral code, events, and community",
    category: "student",
    sections: ["Referral code", "Socials", "Events", "Join community"],
  },
  {
    id: "freelancer",
    name: "Freelancer",
    tagline: "Services, portfolio, pricing, and contact",
    category: "freelancer",
    launch: true,
    sections: ["Services", "Portfolio", "Pricing", "Contact"],
  },
  {
    id: "designer",
    name: "Designer",
    tagline: "Behance-style visual showcase",
    category: "freelancer",
    sections: ["Portfolio grid", "Case studies", "Services", "Contact"],
  },
  {
    id: "developer",
    name: "Developer",
    tagline: "GitHub-centric layout for builders",
    category: "freelancer",
    sections: ["GitHub", "Projects", "Blog", "Contact"],
  },
  {
    id: "product-showcase",
    name: "Product Showcase",
    tagline: "Features, pricing, demo, and buy now",
    category: "sales",
    launch: true,
    sections: ["Product", "Features", "Pricing", "Demo", "Buy now"],
  },
  {
    id: "catalog",
    name: "Catalog",
    tagline: "Products and inquiry — built for WhatsApp sellers",
    category: "sales",
    sections: ["Products", "Categories", "Inquiry button", "WhatsApp"],
  },
  {
    id: "conference-speaker",
    name: "Conference Speaker",
    tagline: "Bio, sessions, and social proof",
    category: "event",
    sections: ["Bio", "Sessions", "Socials", "Book"],
  },
  {
    id: "event-landing",
    name: "Event Landing Page",
    tagline: "Schedule, venue, and registration",
    category: "event",
    sections: ["Schedule", "Venue", "Registration", "Speakers"],
  },
  {
    id: "apple-style",
    name: "Apple Style",
    tagline: "Ultra minimal, typography-first",
    category: "premium",
    proOnly: true,
    sections: ["Hero", "Links", "Featured", "Contact"],
  },
  {
    id: "linear-style",
    name: "Linear Style",
    tagline: "Dark, modern SaaS aesthetic",
    category: "premium",
    proOnly: true,
    sections: ["Hero", "Links", "Socials"],
  },
  {
    id: "arc-style",
    name: "Arc Style",
    tagline: "Beautiful gradients and depth",
    category: "premium",
    proOnly: true,
    sections: ["Hero", "Links", "Featured", "Contact"],
  },
  {
    id: "luxury-black",
    name: "Luxury Black",
    tagline: "Premium brands and high-end services",
    category: "premium",
    proOnly: true,
    sections: ["Hero", "Services", "Gallery", "Contact"],
  },
  {
    id: "glassmorphism",
    name: "Glassmorphism",
    tagline: "Modern startup look with frosted panels",
    category: "premium",
    proOnly: true,
    sections: ["Hero", "Links", "Socials", "CTA"],
  },
  {
    id: "nfc-business-card",
    name: "NFC Business Card",
    tagline: "One tap from printed NFC cards",
    category: "house-of-print",
    exclusive: true,
    sections: ["Call", "WhatsApp", "Email", "Website", "Save Contact", "Location"],
  },
  {
    id: "qr-business-card",
    name: "QR Business Card",
    tagline: "Large CTAs optimized for visiting cards",
    category: "house-of-print",
    exclusive: true,
    sections: ["Save Contact", "WhatsApp", "Call", "Website"],
  },
];

export const LAUNCH_TEMPLATES = PAGE_TEMPLATES.filter((t) => t.launch);

export function getPageTemplate(id: string | null | undefined): PageTemplate | undefined {
  if (!id) return undefined;
  return PAGE_TEMPLATES.find((t) => t.id === id);
}

export function isValidPageTemplateId(id: string): boolean {
  return PAGE_TEMPLATES.some((t) => t.id === id);
}

export function templatesByCategory(): Array<{ category: PageTemplateCategory; templates: PageTemplate[] }> {
  const order = Object.keys(PAGE_TEMPLATE_CATEGORIES) as PageTemplateCategory[];
  return order
    .map((category) => ({
      category,
      templates: PAGE_TEMPLATES.filter((t) => t.category === category),
    }))
    .filter((g) => g.templates.length > 0);
}

export function registerUrlForTemplate(templateId: string): string {
  return `/register?template=${encodeURIComponent(templateId)}`;
}
