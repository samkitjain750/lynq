export type SocialPlatformId =
  | "instagram"
  | "facebook"
  | "x"
  | "linkedin"
  | "youtube"
  | "pinterest"
  | "whatsapp"
  | "whatsapp_channel"
  | "telegram"
  | "phone"
  | "maps";

export type SocialPlatform = {
  id: SocialPlatformId;
  name: string;
  placeholder: string;
  color: string;
};

export const SOCIAL_PLATFORMS: SocialPlatform[] = [
  { id: "instagram", name: "Instagram", placeholder: "https://instagram.com/you", color: "#E4405F" },
  { id: "facebook", name: "Facebook", placeholder: "https://facebook.com/you", color: "#1877F2" },
  { id: "x", name: "X", placeholder: "https://x.com/you", color: "#000000" },
  { id: "linkedin", name: "LinkedIn", placeholder: "https://linkedin.com/in/you", color: "#0A66C2" },
  { id: "youtube", name: "YouTube", placeholder: "https://youtube.com/@you", color: "#FF0000" },
  { id: "pinterest", name: "Pinterest", placeholder: "https://pinterest.com/you", color: "#BD081C" },
  { id: "whatsapp", name: "WhatsApp", placeholder: "https://wa.me/919876543210", color: "#25D366" },
  { id: "whatsapp_channel", name: "WhatsApp Channel", placeholder: "https://whatsapp.com/channel/…", color: "#25D366" },
  { id: "telegram", name: "Telegram", placeholder: "https://t.me/you", color: "#26A5E4" },
  { id: "phone", name: "Call", placeholder: "919876543210", color: "#2563EB" },
  { id: "maps", name: "Google Maps", placeholder: "https://maps.google.com/?q=Your+Business", color: "#34A853" },
];

export function getSocialPlatform(id: string) {
  return SOCIAL_PLATFORMS.find((p) => p.id === id);
}
