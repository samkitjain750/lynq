import type { CardDesignAnalysis } from "./types.js";
import { themeDefaultsForTemplate } from "../../lib/page-templates.js";
import {
  contrastButtonTextColor,
  isThemeBackgroundDark,
  normalizeCssColor,
} from "../../lib/css-color.js";

const STYLE_TO_TEMPLATE: Record<string, string> = {
  corporate: "company-profile",
  minimal: "blank_profile",
  luxury: "freelancer",
  modern: "company-profile",
  creative: "creator-pro",
  professional: "business-card",
  traditional: "business-card",
  bold: "product-showcase",
};

export function selectThemeFromCardDesign(design: CardDesignAnalysis | null): {
  template_id: string;
  preset: string;
  background_color: string;
  background_gradient: string | null;
  button_color: string;
  button_text_color: string;
  text_color: string;
  button_style?: string;
  button_radius?: number;
  show_contact_card?: boolean;
} {
  return buildThemeFields(design, STYLE_TO_TEMPLATE[(design?.style ?? "professional").toLowerCase()] ?? "business-card");
}

/** Card-scanner profiles use a dedicated layout: social icons + contact CTAs, no services/portfolio/links dupes. */
export function selectThemeForCardScanner(design: CardDesignAnalysis | null) {
  return buildThemeFields(design, "card-scanner");
}

function buildThemeFields(design: CardDesignAnalysis | null, templateId: string): {
  template_id: string;
  preset: string;
  background_color: string;
  background_gradient: string | null;
  button_color: string;
  button_text_color: string;
  text_color: string;
  button_style?: string;
  button_radius?: number;
  show_contact_card?: boolean;
} {
  const style = (design?.style ?? "professional").toLowerCase();
  const defaults = themeDefaultsForTemplate(templateId);

  const primaryRaw = design?.primary_color ?? defaults.background_color;
  const secondaryRaw = design?.secondary_color ?? defaults.button_color;
  const primary = normalizeCssColor(primaryRaw) ?? normalizeCssColor(defaults.background_color) ?? "#ffffff";
  const secondary = normalizeCssColor(secondaryRaw) ?? normalizeCssColor(defaults.button_color) ?? "#4a6cff";

  let background_gradient = defaults.background_gradient;
  if (design?.primary_color && design?.secondary_color) {
    if (style === "luxury" || style === "bold") {
      background_gradient = `linear-gradient(165deg, ${design.primary_color} 0%, ${design.secondary_color} 100%)`;
    } else if (style === "corporate" || style === "modern") {
      background_gradient = `linear-gradient(180deg, ${design.primary_color}22 0%, #ffffff 60%)`;
    }
  }

  const isDark = isThemeBackgroundDark({
    background_color: primary,
    background_gradient,
  });
  const accentRaw = design?.accent_color ?? secondaryRaw;
  const buttonColor = normalizeCssColor(accentRaw) ?? secondary;

  return {
    template_id: templateId,
    preset: defaults.preset,
    background_color: primary,
    background_gradient,
    button_color: buttonColor,
    button_text_color: contrastButtonTextColor(buttonColor),
    text_color: isDark ? "#f8fafc" : defaults.text_color,
    button_style: defaults.button_style,
    button_radius: defaults.button_radius,
    show_contact_card: true,
  };
}
