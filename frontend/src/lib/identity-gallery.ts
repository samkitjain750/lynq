import type { PageTemplate, PageTemplateCategory } from "@/lib/page-templates";
import { PAGE_TEMPLATES } from "@/lib/page-templates";

export type GalleryCategory =
  | "all"
  | "creators"
  | "professionals"
  | "business"
  | "events"
  | "students"
  | "premium-styles";

export type IdentityBadge = "most-popular" | "trending" | "new" | "free" | "premium" | "exclusive" | "recommended";

export type BentoSize = "large" | "medium" | "small";

export type IdentityPreviewConfig = {
  bg: string;
  textColor: string;
  buttonBg: string;
  buttonText: string;
  avatarGradient: string;
  displayName: string;
  handle: string;
  links: string[];
  bio?: string;
};

export type IdentityGalleryMeta = {
  description: string;
  featurePills: string[];
  badges?: IdentityBadge[];
  bentoSize: BentoSize;
  featured?: boolean;
  preview: IdentityPreviewConfig;
};

export const GALLERY_CATEGORIES: { id: GalleryCategory; label: string }[] = [
  { id: "all", label: "All" },
  { id: "creators", label: "Creators" },
  { id: "professionals", label: "Professionals" },
  { id: "business", label: "Business" },
  { id: "events", label: "Events" },
  { id: "students", label: "Students" },
  { id: "premium-styles", label: "Premium Styles" },
];

export const FEATURED_IDENTITY_IDS = [
  "creator-pro",
  "personal-brand",
  "business-card",
  "company-profile",
  "wedding-couple",
  "student-portfolio",
] as const;

const CATEGORY_GROUPS: Record<Exclude<GalleryCategory, "all" | "premium-styles">, PageTemplateCategory[]> = {
  creators: ["creator", "content"],
  professionals: ["personal", "freelancer", "sales"],
  business: ["business", "company", "local"],
  events: ["wedding", "event"],
  students: ["student"],
};

/** Identities shown in the main gallery (excludes premium skins & House of Print). */
export const GALLERY_IDENTITIES = PAGE_TEMPLATES.filter(
  (t) => t.category !== "premium" && t.category !== "house-of-print",
);

export const PREMIUM_STYLE_TEMPLATES = PAGE_TEMPLATES.filter((t) => t.category === "premium");

export const HOUSE_OF_PRINT_TEMPLATES = PAGE_TEMPLATES.filter((t) => t.category === "house-of-print");

const BADGE_LABELS: Record<IdentityBadge, string> = {
  "most-popular": "Most Popular",
  trending: "Trending",
  new: "New",
  free: "Free",
  premium: "Premium",
  exclusive: "Exclusive",
  recommended: "Recommended",
};

export function badgeLabel(badge: IdentityBadge): string {
  return BADGE_LABELS[badge];
}

const GALLERY_META: Record<string, IdentityGalleryMeta> = {
  blank_profile: {
    description:
      "Start from scratch and build your own page with links, sections, buttons, social profiles, forms, products, galleries, files, and custom content.",
    featurePills: ["Profile", "Links", "Add sections", "Your layout"],
    badges: ["recommended"],
    bentoSize: "large",
    featured: true,
    preview: {
      bg: "linear-gradient(180deg, #eef4ff 0%, #ffffff 55%, #f8fafc 100%)",
      textColor: "#0f172a",
      buttonBg: "#4a6cff",
      buttonText: "#ffffff",
      avatarGradient: "linear-gradient(135deg, #3ccbff, #4a6cff)",
      displayName: "Your Name",
      handle: "@yourname",
      links: ["Add your first link"],
    },
  },
  "creator-pro": {
    description: "Built for YouTubers, streamers, and creators who need video, socials, and brand deals in one link.",
    featurePills: ["YouTube", "Instagram", "Latest Video", "Brand Collab"],
    badges: ["trending"],
    bentoSize: "large",
    featured: true,
    preview: {
      bg: "linear-gradient(165deg, #1e1b4b 0%, #4c1d95 45%, #7c3aed 100%)",
      textColor: "#f8fafc",
      buttonBg: "rgba(255,255,255,0.95)",
      buttonText: "#4c1d95",
      avatarGradient: "linear-gradient(135deg, #f472b6, #a855f7)",
      displayName: "Bhuvan Bam",
      handle: "@bhuvan.bam",
      bio: "Comedy · Stories · BB Ki Vines",
      links: ["Latest Video", "YouTube", "Instagram", "Brand Collab"],
    },
  },
  "personal-brand": {
    description: "Perfect for coaches, speakers, and consultants who sell expertise and book calls.",
    featurePills: ["About", "Services", "Testimonials", "Book a Call"],
    badges: ["most-popular"],
    bentoSize: "medium",
    featured: true,
    preview: {
      bg: "linear-gradient(180deg, #0f172a 0%, #1e293b 100%)",
      textColor: "#f1f5f9",
      buttonBg: "#4a6cff",
      buttonText: "#ffffff",
      avatarGradient: "linear-gradient(135deg, #3ccbff, #4a6cff)",
      displayName: "Rujuta Diwekar",
      handle: "@rujuta",
      bio: "Nutritionist · Author · Speaker",
      links: ["About Me", "Services", "Testimonials", "Book a Call"],
    },
  },
  "content-hub": {
    description: "Newsletter writers and bloggers who publish across articles, video, and podcast.",
    featurePills: ["Articles", "YouTube", "Podcast"],
    bentoSize: "small",
    preview: {
      bg: "linear-gradient(165deg, #134e4a 0%, #0f766e 100%)",
      textColor: "#ecfdf5",
      buttonBg: "#ffffff",
      buttonText: "#0f766e",
      avatarGradient: "linear-gradient(135deg, #5eead4, #14b8a6)",
      displayName: "The Desi Edit",
      handle: "@desiedit",
      bio: "Culture, food & stories from India",
      links: ["Latest Article", "YouTube", "Podcast"],
    },
  },
  "business-card": {
    description: "Perfect for professionals, sales teams, and networking — contact in one tap.",
    featurePills: ["WhatsApp", "Call", "Website", "Save Contact"],
    badges: ["most-popular", "free"],
    bentoSize: "large",
    featured: true,
    preview: {
      bg: "linear-gradient(165deg, #0c4a6e 0%, #0369a1 50%, #0ea5e9 100%)",
      textColor: "#f0f9ff",
      buttonBg: "#ffffff",
      buttonText: "#0369a1",
      avatarGradient: "linear-gradient(135deg, #38bdf8, #0ea5e9)",
      displayName: "Rahul Sharma",
      handle: "@rahulsharma",
      bio: "Sales · Networking · Just Lynk It.",
      links: ["Call Me", "WhatsApp", "Website", "Save Contact"],
    },
  },
  "company-profile": {
    description: "Showcase your team, services, and portfolio with a polished company presence.",
    featurePills: ["About", "Services", "Portfolio", "Team"],
    bentoSize: "medium",
    featured: true,
    preview: {
      bg: "linear-gradient(180deg, #18181b 0%, #27272a 100%)",
      textColor: "#fafafa",
      buttonBg: "#fafafa",
      buttonText: "#18181b",
      avatarGradient: "linear-gradient(135deg, #71717a, #a1a1aa)",
      displayName: "MapleWorks India",
      handle: "@mapleworks",
      bio: "Design studio · Mumbai & Bengaluru",
      links: ["About Us", "Services", "Portfolio", "Our Team"],
    },
  },
  "local-business": {
    description: "Restaurants, salons, gyms, and clinics — location-first with reviews and WhatsApp.",
    featurePills: ["Location", "Menu", "Reviews", "WhatsApp"],
    bentoSize: "small",
    preview: {
      bg: "linear-gradient(165deg, #7c2d12 0%, #c2410c 100%)",
      textColor: "#fff7ed",
      buttonBg: "#ffffff",
      buttonText: "#c2410c",
      avatarGradient: "linear-gradient(135deg, #fdba74, #fb923c)",
      displayName: "Chai Ki Dukaan",
      handle: "@chaikidukaan",
      bio: "Kolkata · Snacks · Chai since 1998",
      links: ["Directions", "Our Menu", "Reviews", "WhatsApp"],
    },
  },
  "wedding-couple": {
    description: "Share your love story, gallery, RSVP, and venue — beautifully in one place.",
    featurePills: ["Couple Story", "Gallery", "RSVP", "Venue"],
    badges: ["new"],
    bentoSize: "medium",
    featured: true,
    preview: {
      bg: "linear-gradient(165deg, #831843 0%, #be185d 40%, #fda4af 100%)",
      textColor: "#fff1f2",
      buttonBg: "rgba(255,255,255,0.92)",
      buttonText: "#9d174d",
      avatarGradient: "linear-gradient(135deg, #fda4af, #f9a8d4)",
      displayName: "Ankita & Sahil",
      handle: "@ankita-sahil",
      bio: "Getting married · 14 Dec 2026",
      links: ["Our Story", "Gallery", "RSVP", "Venue & Maps"],
    },
  },
  "wedding-invitation": {
    description: "Event schedules, family details, and RSVP for multi-day celebrations.",
    featurePills: ["Events", "Schedule", "RSVP", "Location"],
    bentoSize: "small",
    preview: {
      bg: "linear-gradient(165deg, #4a044e 0%, #86198f 100%)",
      textColor: "#fdf4ff",
      buttonBg: "#ffffff",
      buttonText: "#86198f",
      avatarGradient: "linear-gradient(135deg, #e879f9, #d946ef)",
      displayName: "Priya & Rohan",
      handle: "@priya-rohan",
      bio: "Wedding invitation · Jaipur",
      links: ["Events", "Schedule", "RSVP", "Location"],
    },
  },
  "digital-wedding-card": {
    description: "Premium animated invitation experience for unforgettable weddings.",
    featurePills: ["Animated Intro", "Events", "RSVP", "Gallery"],
    badges: ["premium"],
    bentoSize: "small",
    preview: {
      bg: "linear-gradient(165deg, #1c1917 0%, #44403c 50%, #a8a29e 100%)",
      textColor: "#fafaf9",
      buttonBg: "linear-gradient(90deg, #d4af37, #f5d76e)",
      buttonText: "#1c1917",
      avatarGradient: "linear-gradient(135deg, #d4af37, #fbbf24)",
      displayName: "Kavya & Arjun",
      handle: "@kavya-arjun",
      bio: "A celebration of love",
      links: ["Open Invitation", "Events", "RSVP", "Gallery"],
    },
  },
  "student-portfolio": {
    description: "Stand out with resume, projects, GitHub, and LinkedIn — built for students.",
    featurePills: ["Resume", "Projects", "GitHub", "LinkedIn"],
    badges: ["free"],
    bentoSize: "medium",
    featured: true,
    preview: {
      bg: "linear-gradient(165deg, #1e3a8a 0%, #2563eb 100%)",
      textColor: "#eff6ff",
      buttonBg: "#ffffff",
      buttonText: "#1d4ed8",
      avatarGradient: "linear-gradient(135deg, #60a5fa, #3b82f6)",
      displayName: "Ishaan Bansal",
      handle: "@ishaanb",
      bio: "CS undergrad · IIT Delhi '26",
      links: ["Resume", "Projects", "GitHub", "LinkedIn"],
    },
  },
  "campus-ambassador": {
    description: "Referral codes, events, and community building for campus leaders.",
    featurePills: ["Referral", "Events", "Socials", "Community"],
    bentoSize: "small",
    preview: {
      bg: "linear-gradient(165deg, #14532d 0%, #16a34a 100%)",
      textColor: "#f0fdf4",
      buttonBg: "#ffffff",
      buttonText: "#15803d",
      avatarGradient: "linear-gradient(135deg, #4ade80, #22c55e)",
      displayName: "Aarav Singh",
      handle: "@aaravcampus",
      bio: "Campus ambassador · DU",
      links: ["Referral Code", "Events", "Instagram", "Join Community"],
    },
  },
  freelancer: {
    description: "Show services, portfolio, and pricing — convert visitors into clients.",
    featurePills: ["Services", "Portfolio", "Pricing", "Contact"],
    bentoSize: "medium",
    preview: {
      bg: "linear-gradient(165deg, #312e81 0%, #4338ca 100%)",
      textColor: "#eef2ff",
      buttonBg: "#ffffff",
      buttonText: "#4338ca",
      avatarGradient: "linear-gradient(135deg, #818cf8, #6366f1)",
      displayName: "Meera Iyer",
      handle: "@meera.works",
      bio: "Freelance designer · Bengaluru",
      links: ["Services", "Portfolio", "Pricing", "Get in Touch"],
    },
  },
  designer: {
    description: "Behance-style visual showcase for designers and creative freelancers.",
    featurePills: ["Portfolio", "Case Studies", "Services", "Contact"],
    bentoSize: "small",
    preview: {
      bg: "linear-gradient(165deg, #18181b 0%, #3f3f46 100%)",
      textColor: "#fafafa",
      buttonBg: "#fafafa",
      buttonText: "#18181b",
      avatarGradient: "linear-gradient(135deg, #f472b6, #ec4899)",
      displayName: "Aanya Khanna",
      handle: "@aanyak",
      bio: "Brand & UI design",
      links: ["Portfolio", "Case Studies", "Services", "Contact"],
    },
  },
  developer: {
    description: "GitHub-centric layout for builders, engineers, and open-source contributors.",
    featurePills: ["GitHub", "Projects", "Blog", "Contact"],
    bentoSize: "small",
    preview: {
      bg: "linear-gradient(165deg, #0f172a 0%, #1e293b 100%)",
      textColor: "#e2e8f0",
      buttonBg: "#22c55e",
      buttonText: "#052e16",
      avatarGradient: "linear-gradient(135deg, #34d399, #10b981)",
      displayName: "Rohit Verma",
      handle: "@rohitdev",
      bio: "Full-stack · Open source",
      links: ["GitHub", "Projects", "Blog", "Contact"],
    },
  },
  "product-showcase": {
    description: "Launch products with features, pricing, demo, and buy-now CTAs.",
    featurePills: ["Product", "Features", "Pricing", "Buy Now"],
    badges: ["trending"],
    bentoSize: "small",
    preview: {
      bg: "linear-gradient(165deg, #0c0a09 0%, #292524 100%)",
      textColor: "#fafaf9",
      buttonBg: "#4a6cff",
      buttonText: "#ffffff",
      avatarGradient: "linear-gradient(135deg, #3ccbff, #4a6cff)",
      displayName: "Rozana App",
      handle: "@rozana",
      bio: "Daily essentials, delivered fast",
      links: ["Features", "Pricing", "Watch Demo", "Buy Now"],
    },
  },
  catalog: {
    description: "Product catalogs and inquiry flows built for WhatsApp sellers.",
    featurePills: ["Products", "Categories", "Inquiry", "WhatsApp"],
    bentoSize: "small",
    preview: {
      bg: "linear-gradient(165deg, #713f12 0%, #b45309 100%)",
      textColor: "#fffbeb",
      buttonBg: "#ffffff",
      buttonText: "#b45309",
      avatarGradient: "linear-gradient(135deg, #fcd34d, #f59e0b)",
      displayName: "Jaipur Crafts",
      handle: "@jaipurcrafts",
      bio: "Handmade · WhatsApp orders",
      links: ["Shop All", "Categories", "Send Inquiry", "WhatsApp"],
    },
  },
  "conference-speaker": {
    description: "Bio, sessions, and social proof for speakers and thought leaders.",
    featurePills: ["Bio", "Sessions", "Socials", "Book"],
    bentoSize: "small",
    preview: {
      bg: "linear-gradient(165deg, #1e1b4b 0%, #312e81 100%)",
      textColor: "#e0e7ff",
      buttonBg: "#ffffff",
      buttonText: "#312e81",
      avatarGradient: "linear-gradient(135deg, #a5b4fc, #818cf8)",
      displayName: "Sudha Murty",
      handle: "@sudhamurty",
      bio: "Author · Philanthropist · Speaker",
      links: ["Speaker Bio", "Sessions", "LinkedIn", "Book Me"],
    },
  },
  "event-landing": {
    description: "Schedule, venue, registration, and speakers for conferences and events.",
    featurePills: ["Schedule", "Venue", "Register", "Speakers"],
    bentoSize: "small",
    preview: {
      bg: "linear-gradient(165deg, #164e63 0%, #0891b2 100%)",
      textColor: "#ecfeff",
      buttonBg: "#ffffff",
      buttonText: "#0e7490",
      avatarGradient: "linear-gradient(135deg, #67e8f9, #22d3ee)",
      displayName: "Mumbai Tech Week",
      handle: "@mumbai-tech",
      bio: "India's builder conference · 2026",
      links: ["Schedule", "Venue", "Register", "Speakers"],
    },
  },
};

const PREMIUM_STYLE_PREVIEWS: Record<string, IdentityPreviewConfig & { styleNote: string }> = {
  "apple-style": {
    styleNote: "Ultra minimal, typography-first",
    bg: "#f5f5f7",
    textColor: "#1d1d1f",
    buttonBg: "#1d1d1f",
    buttonText: "#f5f5f7",
    avatarGradient: "linear-gradient(135deg, #e5e5ea, #d1d1d6)",
    displayName: "Arjun Mehta",
    handle: "@arjun",
    bio: "Less is more",
    links: ["Featured", "Work", "Contact"],
  },
  "linear-style": {
    styleNote: "Dark, modern SaaS aesthetic",
    bg: "linear-gradient(180deg, #08090a 0%, #141516 100%)",
    textColor: "#f4f4f5",
    buttonBg: "#5e6ad2",
    buttonText: "#ffffff",
    avatarGradient: "linear-gradient(135deg, #5e6ad2, #8b5cf6)",
    displayName: "Priya Nair",
    handle: "@priya",
    bio: "Product · SaaS · Bangalore",
    links: ["Product", "Changelog"],
  },
  "arc-style": {
    styleNote: "Beautiful gradients and depth",
    bg: "linear-gradient(165deg, #ff6b6b 0%, #feca57 35%, #48dbfb 70%, #5f27cd 100%)",
    textColor: "#ffffff",
    buttonBg: "rgba(255,255,255,0.2)",
    buttonText: "#ffffff",
    avatarGradient: "linear-gradient(135deg, #ff9ff3, #54a0ff)",
    displayName: "Dev Patel",
    handle: "@devpatel",
    bio: "Creative · Color · Depth",
    links: ["Spaces", "Links", "Contact"],
  },
  "luxury-black": {
    styleNote: "Premium brands and high-end services",
    bg: "linear-gradient(180deg, #0a0a0a 0%, #171717 100%)",
    textColor: "#fafafa",
    buttonBg: "linear-gradient(90deg, #d4af37, #f5d76e)",
    buttonText: "#0a0a0a",
    avatarGradient: "linear-gradient(135deg, #d4af37, #ca8a04)",
    displayName: "Vikram Malhotra",
    handle: "@vikram",
    bio: "Luxury brands · Delhi",
    links: ["Services", "Gallery", "Inquire"],
  },
  glassmorphism: {
    styleNote: "Modern startup look with frosted panels",
    bg: "linear-gradient(165deg, #667eea 0%, #764ba2 100%)",
    textColor: "#ffffff",
    buttonBg: "rgba(255,255,255,0.25)",
    buttonText: "#ffffff",
    avatarGradient: "linear-gradient(135deg, rgba(255,255,255,0.4), rgba(255,255,255,0.15))",
    displayName: "Kiara Shah",
    handle: "@kiara",
    bio: "Startup founder · Mumbai",
    links: ["Product", "Socials", "Get Started"],
  },
};

export function galleryMetaFor(template: PageTemplate): IdentityGalleryMeta {
  const existing = GALLERY_META[template.id];
  if (existing) return existing;

  return {
    description: template.tagline,
    featurePills: template.sections.slice(0, 4),
    bentoSize: "small",
    preview: {
      bg: "linear-gradient(165deg, #4a6cff 0%, #7a3cff 100%)",
      textColor: "#ffffff",
      buttonBg: "#ffffff",
      buttonText: "#4a6cff",
      avatarGradient: "linear-gradient(135deg, #3ccbff, #7a3cff)",
      displayName: template.name,
      handle: "@aapka-naam",
      links: template.sections.slice(0, 4),
    },
  };
}

export function premiumStylePreview(id: string) {
  return PREMIUM_STYLE_PREVIEWS[id];
}

export function filterGalleryIdentities(
  category: GalleryCategory,
): PageTemplate[] {
  if (category === "premium-styles") return [];

  let list = [...GALLERY_IDENTITIES];

  if (category !== "all") {
    const cats = CATEGORY_GROUPS[category];
    list = list.filter((t) => cats.includes(t.category));
  }

  const featured = FEATURED_IDENTITY_IDS.filter((id) => list.some((t) => t.id === id));
  const featuredSet = new Set<string>(featured);
  const featuredTemplates = featured
    .map((id) => list.find((t) => t.id === id))
    .filter((t): t is PageTemplate => Boolean(t));
  const rest = list.filter((t) => !featuredSet.has(t.id));

  return [...featuredTemplates, ...rest];
}

export function bentoGridClass(size: BentoSize): string {
  switch (size) {
    case "large":
      return "sm:col-span-2 lg:col-span-2 lg:row-span-2";
    case "medium":
      return "sm:col-span-1 lg:col-span-1 lg:row-span-2";
    default:
      return "sm:col-span-1";
  }
}
