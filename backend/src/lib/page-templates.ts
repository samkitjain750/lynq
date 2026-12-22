/**
 * Identity template defaults — keep IDs in sync with frontend/src/lib/page-templates.ts
 */

export type TemplateThemeDefaults = {
  preset: string;
  background_color: string;
  background_gradient: string | null;
  button_color: string;
  button_text_color: string;
  text_color: string;
  button_style?: string;
  button_radius?: number;
  show_footer?: boolean;
  show_forms?: boolean;
  show_contact_card?: boolean;
};

const DEFAULTS: Record<string, TemplateThemeDefaults> = {
  blank_profile: {
    preset: "identity-blank",
    background_color: "#ffffff",
    background_gradient: "linear-gradient(180deg, #eef4ff 0%, #ffffff 55%, #f8fafc 100%)",
    button_color: "#4a6cff",
    button_text_color: "#ffffff",
    text_color: "#0f172a",
    show_contact_card: false,
    show_forms: true,
  },
  "business-card": {
    preset: "identity-business-card",
    background_color: "#ffffff",
    background_gradient: null,
    button_color: "#4a6cff",
    button_text_color: "#ffffff",
    text_color: "#0f172a",
    show_contact_card: true,
  },
  "card-scanner": {
    preset: "identity-business-card",
    background_color: "#ffffff",
    background_gradient: null,
    button_color: "#4a6cff",
    button_text_color: "#ffffff",
    text_color: "#0f172a",
    show_contact_card: true,
  },
  "personal-brand": {
    preset: "identity-personal-brand",
    background_color: "#f8fafc",
    background_gradient: null,
    button_color: "#0f172a",
    button_text_color: "#ffffff",
    text_color: "#0f172a",
  },
  "creator-pro": {
    preset: "identity-creator-pro",
    background_color: "#fce7f3",
    background_gradient: "linear-gradient(165deg, #fbcfe8 0%, #f472b6 50%, #db2777 100%)",
    button_color: "#ffffff",
    button_text_color: "#be185d",
    text_color: "#831843",
    button_style: "soft",
    button_radius: 20,
  },
  freelancer: {
    preset: "identity-freelancer",
    background_color: "#0f172a",
    background_gradient: null,
    button_color: "#4a6cff",
    button_text_color: "#ffffff",
    text_color: "#f8fafc",
  },
  "student-portfolio": {
    preset: "identity-student",
    background_color: "#ffffff",
    background_gradient: null,
    button_color: "#7a3cff",
    button_text_color: "#ffffff",
    text_color: "#0f172a",
  },
  "company-profile": {
    preset: "identity-company",
    background_color: "#0c4a6e",
    background_gradient: "linear-gradient(165deg, #0ea5e9 0%, #0369a1 50%, #0c4a6e 100%)",
    button_color: "#ffffff",
    button_text_color: "#0369a1",
    text_color: "#f0f9ff",
    button_style: "soft",
    button_radius: 16,
  },
  "wedding-couple": {
    preset: "identity-wedding",
    background_color: "#fdf2f8",
    background_gradient: "linear-gradient(180deg, #fce7f3 0%, #fbcfe8 100%)",
    button_color: "#9d174d",
    button_text_color: "#ffffff",
    text_color: "#831843",
    button_radius: 24,
  },
  "product-showcase": {
    preset: "identity-product",
    background_color: "#050816",
    background_gradient: null,
    button_color: "#3ccbff",
    button_text_color: "#050816",
    text_color: "#ffffff",
  },
  "content-hub": {
    preset: "identity-content-hub",
    background_color: "#ffffff",
    background_gradient: null,
    button_color: "#0f172a",
    button_text_color: "#ffffff",
    text_color: "#0f172a",
  },
  "local-business": {
    preset: "identity-local",
    background_color: "#ecfdf5",
    background_gradient: null,
    button_color: "#059669",
    button_text_color: "#ffffff",
    text_color: "#064e3b",
  },
  "wedding-invitation": {
    preset: "identity-wedding-invite",
    background_color: "#fffbeb",
    background_gradient: null,
    button_color: "#b45309",
    button_text_color: "#ffffff",
    text_color: "#78350f",
  },
  "nfc-business-card": {
    preset: "identity-nfc",
    background_color: "#ffffff",
    background_gradient: null,
    button_color: "#4a6cff",
    button_text_color: "#ffffff",
    text_color: "#0f172a",
    show_contact_card: true,
  },
  "qr-business-card": {
    preset: "identity-qr",
    background_color: "#f8fafc",
    background_gradient: null,
    button_color: "#4a6cff",
    button_text_color: "#ffffff",
    text_color: "#0f172a",
    show_contact_card: true,
  },
  "linear-style": {
    preset: "identity-linear",
    background_color: "#0f172a",
    background_gradient: null,
    button_color: "#4a6cff",
    button_text_color: "#ffffff",
    text_color: "#e2e8f0",
  },
  "luxury-black": {
    preset: "identity-luxury",
    background_color: "#0a0a0a",
    background_gradient: null,
    button_color: "#d4af37",
    button_text_color: "#0a0a0a",
    text_color: "#fafafa",
  },
};

const VALID_IDS = new Set([
  "blank_profile",
  "creator-pro",
  "personal-brand",
  "content-hub",
  "business-card",
  "card-scanner",
  "company-profile",
  "local-business",
  "wedding-couple",
  "wedding-invitation",
  "digital-wedding-card",
  "student-portfolio",
  "campus-ambassador",
  "freelancer",
  "designer",
  "developer",
  "product-showcase",
  "catalog",
  "conference-speaker",
  "event-landing",
  "apple-style",
  "linear-style",
  "arc-style",
  "luxury-black",
  "glassmorphism",
  "nfc-business-card",
  "qr-business-card",
]);

export function isValidTemplateId(id: string): boolean {
  return VALID_IDS.has(id);
}

export function themeDefaultsForTemplate(templateId: string): TemplateThemeDefaults & { template_id: string } {
  const base = DEFAULTS[templateId] ?? DEFAULTS.blank_profile;
  return { ...base, template_id: templateId };
}
