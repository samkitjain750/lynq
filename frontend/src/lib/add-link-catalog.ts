import type { SocialPlatformId } from "@/lib/social-platforms";

export type AddCategoryId = "suggested" | "icons" | "buttons";

export type AddItemKind = "link" | "social";

export type AddCatalogItem = {
  id: string;
  kind: AddItemKind;
  platformId?: SocialPlatformId | string;
  name: string;
  description: string;
  /** Used for Suggested tab filtering only */
  categories: ("suggested" | "social" | "contact" | "media" | "link")[];
};

export const ADD_CATEGORIES: { id: AddCategoryId; label: string }[] = [
  { id: "suggested", label: "Suggested" },
  { id: "icons", label: "Icons" },
  { id: "buttons", label: "Buttons" },
];

export const ADD_QUICK_TILES: {
  id: string;
  label: string;
  description: string;
  kind: AddItemKind;
  action: "link" | "social" | "category";
  category?: AddCategoryId;
  platformId?: string;
}[] = [
  { id: "tile-link", label: "Link", description: "Full-width button in your links list", kind: "link", action: "link" },
  { id: "tile-social", label: "Social icon", description: "Small icon below your bio", kind: "social", action: "category", category: "icons" },
  { id: "tile-instagram", label: "Instagram button", description: "Full-width Instagram button in links list", kind: "link", action: "link", platformId: "instagram" },
  { id: "tile-youtube", label: "YouTube button", description: "Full-width YouTube button in links list", kind: "link", action: "link", platformId: "youtube" },
  { id: "tile-call", label: "Call", description: "Tap-to-call button in links list", kind: "link", action: "link", platformId: "phone" },
  { id: "tile-whatsapp", label: "WhatsApp icon", description: "WhatsApp icon below your bio", kind: "social", action: "social", platformId: "whatsapp" },
  { id: "tile-maps", label: "Maps", description: "Google Maps icon below your bio", kind: "social", action: "social", platformId: "maps" },
];

export const ADD_CATALOG_ITEMS: AddCatalogItem[] = [
  { id: "instagram-social", kind: "social", platformId: "instagram", name: "Instagram", description: "Icon below your bio → Instagram profile", categories: ["suggested", "social"] },
  { id: "instagram-link", kind: "link", platformId: "instagram", name: "Instagram", description: "Full-width button → your Instagram profile", categories: ["suggested", "social", "media", "link"] },
  { id: "youtube-link", kind: "link", platformId: "youtube", name: "YouTube", description: "Full-width button → your YouTube channel", categories: ["suggested", "media", "link"] },
  { id: "youtube-social", kind: "social", platformId: "youtube", name: "YouTube channel", description: "Icon below your bio → YouTube channel", categories: ["media", "social"] },
  { id: "whatsapp-social", kind: "social", platformId: "whatsapp", name: "WhatsApp", description: "Icon below your bio → open chat", categories: ["suggested", "social", "contact"] },
  { id: "whatsapp-link", kind: "link", platformId: "whatsapp", name: "WhatsApp button", description: "Full-width button → open chat", categories: ["suggested", "contact", "link"] },
  { id: "phone-social", kind: "social", platformId: "phone", name: "Phone", description: "Icon below your bio → tap to call", categories: ["contact", "social"] },
  { id: "phone-link", kind: "link", platformId: "phone", name: "Call button", description: "Full-width button → tap to call", categories: ["contact", "link"] },
  { id: "facebook-social", kind: "social", platformId: "facebook", name: "Facebook", description: "Icon below your bio → Facebook profile", categories: ["social"] },
  { id: "facebook-link", kind: "link", platformId: "facebook", name: "Facebook", description: "Full-width button → your Facebook profile", categories: ["social", "link"] },
  { id: "x-social", kind: "social", platformId: "x", name: "X", description: "Icon below your bio → X profile", categories: ["social"] },
  { id: "x-link", kind: "link", platformId: "x", name: "X", description: "Full-width button → your X profile", categories: ["social", "link"] },
  { id: "linkedin-social", kind: "social", platformId: "linkedin", name: "LinkedIn", description: "Icon below your bio → LinkedIn profile", categories: ["social", "contact"] },
  { id: "linkedin-link", kind: "link", platformId: "linkedin", name: "LinkedIn", description: "Full-width button → your LinkedIn profile", categories: ["social", "contact", "link"] },
  { id: "telegram-social", kind: "social", platformId: "telegram", name: "Telegram", description: "Icon below your bio → Telegram", categories: ["social", "contact"] },
  { id: "telegram-link", kind: "link", platformId: "telegram", name: "Telegram", description: "Full-width button → open Telegram chat", categories: ["social", "contact", "link"] },
  { id: "pinterest-social", kind: "social", platformId: "pinterest", name: "Pinterest", description: "Icon below your bio → Pinterest", categories: ["social", "media"] },
  { id: "pinterest-link", kind: "link", platformId: "pinterest", name: "Pinterest", description: "Full-width button → your Pinterest profile", categories: ["social", "media", "link"] },
  { id: "maps-social", kind: "social", platformId: "maps", name: "Google Maps", description: "Icon below your bio → your location", categories: ["contact", "social", "suggested"] },
  { id: "maps-link", kind: "link", platformId: "maps", name: "Directions", description: "Full-width button → Google Maps", categories: ["contact", "link"] },
  { id: "generic-link", kind: "link", name: "Custom link", description: "Full-width button → any URL", categories: ["link", "suggested"] },
  { id: "email-link", kind: "link", name: "Email", description: "Full-width button → send email", categories: ["contact", "link"] },
  { id: "website-link", kind: "link", name: "Website", description: "Full-width button → your website", categories: ["link", "contact"] },
];

export function catalogForCategory(category: AddCategoryId, query: string): AddCatalogItem[] {
  const q = query.trim().toLowerCase();
  return ADD_CATALOG_ITEMS.filter((item) => {
    if (category === "icons" && item.kind !== "social") return false;
    if (category === "buttons" && item.kind !== "link") return false;
    if (category === "suggested" && !item.categories.includes("suggested")) return false;
    if (!q) return true;
    return (
      item.name.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q) ||
      (item.platformId?.toLowerCase().includes(q) ?? false)
    );
  });
}

export function searchCatalog(query: string): AddCatalogItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return ADD_CATALOG_ITEMS.filter(
    (item) =>
      item.name.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q) ||
      (item.platformId?.toLowerCase().includes(q) ?? false),
  );
}
