import type { Link as LinkType, SocialLink, Theme, User } from "@/lib/api";
import { BRAND } from "@/lib/branding";
import type { PlatformFeature } from "@/lib/platform";

export const SETUP_DISMISS_KEY = "linkly_setup_checklist_dismissed";
export const SETUP_SHARED_KEY = "linkly_setup_shared";
export const ADMIN_TOUR_DONE_KEY = "lynq_admin_tour_done";
export const TOUR_PROMPT_DISMISSED_KEY = "lynq_tour_prompt_dismissed";
export const TOUR_SKIPPED_KEY = "lynq_tour_skipped";
/** @deprecated use ADMIN_TOUR_DONE_KEY */
export const LINKS_TOUR_DONE_KEY = ADMIN_TOUR_DONE_KEY;

export type SetupStep = {
  id: string;
  title: string;
  description: string;
  to: string;
  cta: string;
  done: boolean;
};

export type SetupContext = {
  profile?: User;
  links: LinkType[];
  socials: SocialLink[];
  theme?: Theme;
  shared: boolean;
};

export function isDesignCustomized(theme: Theme | undefined) {
  if (!theme) return false;
  return (
    theme.preset !== "light" ||
    theme.background_color !== "#ffffff" ||
    theme.button_color !== "#000000" ||
    theme.font_family !== "Inter" ||
    Boolean(theme.background_gradient) ||
    Boolean(theme.background_image)
  );
}

export function buildSetupSteps(ctx: SetupContext): SetupStep[] {
  const activeLinks = ctx.links.filter((l) => l.active);
  const activeSocials = ctx.socials.filter((s) => s.active);
  const { profile, theme, shared } = ctx;

  return [
    {
      id: "bio",
      title: "Add your name and bio",
      description: `This is the first thing visitors see on your ${BRAND.name} page.`,
      to: "/admin/profile",
      cta: "Add name and bio",
      done: Boolean(profile?.display_name?.trim() && profile?.bio?.trim()),
    },
    {
      id: "avatar",
      title: "Add your profile image",
      description: "A photo helps people recognize your page instantly.",
      to: "/admin/profile",
      cta: "Add profile image",
      done: Boolean(profile?.avatar_url),
    },
    {
      id: "socials",
      title: "Add your socials",
      description: "Connect Instagram, WhatsApp, and other profiles.",
      to: "/admin/links",
      cta: "Add socials",
      done: activeSocials.length > 0,
    },
    {
      id: "links",
      title: "Add your first link",
      description: "Share websites, stores, videos, or a WhatsApp chat button.",
      to: "/admin/links",
      cta: "Add links",
      done: activeLinks.length > 0,
    },
    {
      id: "design",
      title: "Customize your design",
      description: "Pick colors, fonts, and a theme that match your brand.",
      to: "/admin/design",
      cta: "Customize design",
      done: isDesignCustomized(theme),
    },
    {
      id: "share",
      title: `Share your ${BRAND.name}`,
      description: "Copy your URL and add it to Instagram, WhatsApp, or your bio.",
      to: "/admin/links",
      cta: "Copy profile URL",
      done: shared,
    },
  ];
}

export type DesignTourTab = "identity" | "theme" | "header" | "wallpaper" | "text" | "buttons";
export type TourStepKind = "welcome" | "spotlight" | "finish";
export type PopoverSide = "top" | "right" | "bottom" | "left";

export type TourStepDef = {
  id: string;
  phase: string;
  kind?: TourStepKind;
  route?: string;
  element?: string;
  title: string;
  description: string;
  clickHint?: string;
  side?: PopoverSide;
  requiresFeature?: PlatformFeature;
  optional?: boolean;
  designTab?: DesignTourTab;
  /** Advance when the user clicks the highlighted target */
  advanceOnClick?: boolean;
  /** Block default navigation on click (sidebar links) and only advance the tour */
  interceptClick?: boolean;
};

/** Quick Start tour — welcome card + spotlight steps + finish modal */
export const ADMIN_GUIDED_TOUR: TourStepDef[] = [
  {
    id: "welcome",
    kind: "welcome",
    phase: "Welcome",
    route: "/admin/links",
    element: "[data-tour='profile-header']",
    title: "Learn how to set up your LYNQ page",
    description: "Explore the different ways to customize your links, design, contact card, and more.",
    side: "bottom",
  },
  {
    id: "profile",
    phase: "Profile",
    route: "/admin/links",
    element: "[data-tour='profile-header']",
    title: "Your profile",
    description: "This is the identity visitors see when they open your LYNQ page.",
    side: "bottom",
  },
  {
    id: "add-link",
    phase: "Links",
    route: "/admin/links",
    element: "[data-tour='add-link']",
    title: "Add anything",
    description: "Add websites, WhatsApp, Instagram, email, maps, phone numbers and more.",
    clickHint: "Tap + Add to continue — or use Next below.",
    side: "top",
    advanceOnClick: true,
    interceptClick: true,
  },
  {
    id: "manage-links",
    phase: "Links",
    route: "/admin/links",
    element: "[data-tour='link-list']",
    title: "Edit & organize",
    description: "Drag to reorder, edit details, or hide a link anytime.",
    side: "top",
  },
  {
    id: "live-preview",
    phase: "Preview",
    route: "/admin/links",
    element: "[data-tour='preview']",
    title: "See it live",
    description: "See exactly what visitors see as you make changes.",
    side: "left",
    optional: true,
  },
  {
    id: "design-nav",
    phase: "Design",
    route: "/admin/links",
    element: "[data-tour='nav-design'], [data-tour='mobile-nav-design']",
    title: "Make it yours",
    description: "Choose a theme or customize colors, fonts, buttons and backgrounds.",
    clickHint: "Click Design to continue",
    side: "right",
    advanceOnClick: true,
    interceptClick: true,
  },
  {
    id: "contact-nav",
    phase: "Contact",
    route: "/admin/links",
    element: "[data-tour='nav-contact-card'], [data-tour='mobile-nav-contact']",
    title: "Make yourself saveable",
    description: "Let visitors save your contact details in one tap.",
    clickHint: "Click Contact card to continue",
    side: "right",
    advanceOnClick: true,
    interceptClick: true,
  },
  {
    id: "qr-nav",
    phase: "QR Studio",
    route: "/admin/links",
    element: "[data-tour='nav-qr-studio'], [data-tour='mobile-nav-qr']",
    title: "Create your QR",
    description: "Turn your LYNQ page into a branded QR code with custom styles and your logo.",
    clickHint: "Click QR Studio to continue",
    side: "right",
    requiresFeature: "qrV2",
    advanceOnClick: true,
    interceptClick: true,
  },
  {
    id: "analytics-nav",
    phase: "Analytics",
    route: "/admin/links",
    element: "[data-tour='nav-analytics'], [data-tour='mobile-nav-analytics']",
    title: "Know what's working",
    description: "See visits, clicks and engagement with your LYNQ page.",
    side: "right",
  },
  {
    id: "finish",
    kind: "finish",
    phase: "Done",
    route: "/admin/links",
    title: "You're ready",
    description: "Your LYNQ page is ready to share.",
  },
];

/** @deprecated use ADMIN_GUIDED_TOUR */
export const LINKS_PAGE_TOUR = ADMIN_GUIDED_TOUR;

export function filterGuidedTourSteps(qrEnabled: boolean): TourStepDef[] {
  return ADMIN_GUIDED_TOUR.filter((step) => !step.requiresFeature || (step.requiresFeature === "qrV2" && qrEnabled));
}

export function resolveGuidedTourSteps(qrEnabled: boolean): TourStepDef[] {
  return filterGuidedTourSteps(qrEnabled);
}

/** Skip steps whose targets are not in the DOM (e.g. preview hidden on mobile). */
export function resolveRuntimeTourStep(steps: TourStepDef[], stepId: string): TourStepDef | null {
  let step: TourStepDef | null | undefined = findTourStep(steps, stepId) ?? steps[0];
  const seen = new Set<string>();

  while (step && !seen.has(step.id)) {
    seen.add(step.id);
    if (step.kind === "finish") return step;
    if (!step.element) return step;
    if (resolveTourElement(step.element)) return step;
    if (!step.optional) return step;
    step = getAdjacentTourStep(steps, step.id, "next");
  }

  return steps.find((s) => s.kind === "finish") ?? null;
}

export function findTourStep(steps: TourStepDef[], id: string): TourStepDef | undefined {
  return steps.find((s) => s.id === id);
}

export function tourStepIndex(steps: TourStepDef[], id: string): number {
  return steps.findIndex((s) => s.id === id);
}

/** Spotlight steps only — excludes welcome card and finish modal. */
export function getSpotlightTourSteps(steps: TourStepDef[]): TourStepDef[] {
  return steps.filter((s) => s.kind !== "welcome" && s.kind !== "finish");
}

export function getSpotlightStepIndex(steps: TourStepDef[], stepId: string): number {
  return getSpotlightTourSteps(steps).findIndex((s) => s.id === stepId);
}

export function buildTourStepUrl(step: TourStepDef): string {
  const route = step.route ?? "/admin/links";
  const params = new URLSearchParams({ tour: "1", step: step.id });
  if (step.designTab) params.set("designTab", step.designTab);
  return `${route}?${params.toString()}`;
}

export function getAdjacentTourStep(steps: TourStepDef[], stepId: string, direction: "next" | "prev"): TourStepDef | null {
  const idx = tourStepIndex(steps, stepId);
  if (idx < 0) return null;
  const nextIdx = direction === "next" ? idx + 1 : idx - 1;
  if (nextIdx < 0 || nextIdx >= steps.length) return null;
  return steps[nextIdx] ?? null;
}

export function isElementVisible(el: Element): boolean {
  if (!(el instanceof HTMLElement)) return false;
  const style = window.getComputedStyle(el);
  if (style.display === "none" || style.visibility === "hidden" || style.opacity === "0") return false;
  return el.getClientRects().length > 0;
}

export function resolveTourElement(selector: string): Element | undefined {
  const selectors = selector.split(",").map((s) => s.trim());
  for (const sel of selectors) {
    const nodes = document.querySelectorAll(sel);
    for (const node of nodes) {
      if (isElementVisible(node)) return node;
    }
  }
  return undefined;
}

export function pickPopoverSide(element: Element | undefined, preferred?: PopoverSide): PopoverSide {
  if (preferred) return preferred;
  if (!element || element === document.body) return "bottom";

  const rect = element.getBoundingClientRect();
  const mobile = window.matchMedia("(max-width: 767px)").matches;

  if (mobile) {
    return rect.top > window.innerHeight * 0.42 ? "top" : "bottom";
  }

  const spaceRight = window.innerWidth - rect.right;
  const spaceLeft = rect.left;
  const spaceBottom = window.innerHeight - rect.bottom;

  if (spaceRight > 340) return "right";
  if (spaceLeft > 340) return "left";
  if (spaceBottom > 180) return "bottom";
  return "top";
}
