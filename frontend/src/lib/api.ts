import axios from "axios";
import type { ContactCardExtras } from "@/lib/contact-card";
import { clearSession, getAccessToken, getRefreshToken, setAccessToken, setSession } from "@/lib/auth-session";
import { getManageBusinessUserId } from "@/lib/manage-business-session";

const API_URL = import.meta.env.VITE_API_URL ?? "";

export const api = axios.create({
  baseURL: `${API_URL}/api`,
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  const manageId = getManageBusinessUserId();
  if (manageId) {
    config.headers["X-Manage-Business-User-Id"] = manageId;
  }
  // Browser must set multipart boundary. A bare Content-Type breaks uploads
  // and can surface as ERR_SSL_BAD_RECORD_MAC_ALERT on HTTP/2.
  if (typeof FormData !== "undefined" && config.data instanceof FormData) {
    config.headers.delete("Content-Type");
  }
  return config;
});

let refreshing: Promise<boolean> | null = null;

export async function refreshAccessToken(): Promise<boolean> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) {
    clearSession();
    return false;
  }
  if (!refreshing) {
    refreshing = api
      .post<{ ok: boolean; accessToken: string; refreshToken?: string }>("/auth/refresh", { refreshToken })
      .then((r) => {
        setSession({
          accessToken: r.data.accessToken,
          refreshToken: r.data.refreshToken ?? refreshToken,
        });
        return true;
      })
      .catch(() => {
        clearSession();
        return false;
      })
      .finally(() => {
        refreshing = null;
      });
  }
  return refreshing;
}

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    const path = String(original?.url ?? "");
    if (path.includes("/auth/refresh") || path.includes("/auth/login") || path.includes("/auth/logout") || path.includes("/auth/register")) {
      return Promise.reject(error);
    }
    if (error.response?.status === 401 && original && !original._retry) {
      original._retry = true;
      const ok = await refreshAccessToken();
      if (ok) return api(original);
    }
    return Promise.reject(error);
  },
);

export type User = {
  id: string;
  username: string;
  email: string;
  display_name: string | null;
  bio: string | null;
  avatar_url: string | null;
  showcase_qr_id?: string | null;
  /** Caption shown above the showcase QR on the public link page. */
  showcase_qr_caption?: string | null;
  category: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  contact_work_phone: string | null;
  contact_work_email: string | null;
  contact_company: string | null;
  contact_website: string | null;
  contact_tagline: string | null;
  contact_department: string | null;
  contact_industry: string | null;
  contact_address_line1: string | null;
  contact_address_line2: string | null;
  contact_city: string | null;
  contact_state: string | null;
  contact_postal_code: string | null;
  contact_country: string | null;
  contact_card_data: ContactCardExtras | null;
  date_of_birth?: string | null;
  verified: boolean;
  custom_domain: string | null;
  role?: string;
  must_change_password?: boolean;
  /** Whether the signed-in account can use Visiting Card Scanner. */
  card_scanner_access?: boolean;
  username_changed_at?: string | null;
  username_change_available_at?: string | null;
  can_change_username?: boolean;
  created_at: string;
};

export type Link = {
  id: string;
  user_id: string;
  title: string;
  url: string;
  thumbnail: string | null;
  /** How the thumbnail fills the icon slot — contain shows full image, cover may crop. */
  thumbnail_fit?: "cover" | "contain";
  /** Maps links only — embed shows map card, button uses the standard link button. */
  maps_display?: "embed" | "button";
  slug: string | null;
  description: string | null;
  position: number;
  active: boolean;
  featured: boolean;
  click_count: number;
  scheduled_at: string | null;
  scheduled_end_at: string | null;
  schedule_weekdays: number[] | null;
  schedule_daily_start: string | null;
  schedule_daily_end: string | null;
  created_at: string;
};

export type Theme = {
  user_id: string;
  preset: string;
  template_id?: string;
  background_color: string;
  background_gradient: string | null;
  background_image: string | null;
  background_position?: string | null;
  button_style: string;
  button_radius: number;
  button_shadow: string;
  button_color: string;
  button_text_color: string;
  font_family: string;
  text_color: string;
  avatar_shape: string;
  brand_logo?: string | null;
  show_footer?: boolean;
  show_forms?: boolean;
  show_contact_card?: boolean;
};

export type SavedTheme = {
  id: string;
  name: string;
  background_color: string;
  background_gradient: string | null;
  background_image: string | null;
  background_position?: string | null;
  button_style: string;
  button_radius: number;
  button_shadow: string;
  button_color: string;
  button_text_color: string;
  font_family: string;
  text_color: string;
  avatar_shape: string;
  brand_logo?: string | null;
  created_at: string;
};

export type SocialLink = {
  id: string;
  user_id: string;
  platform: string;
  url: string;
  position: number;
  active: boolean;
  created_at: string;
};

export type { ProfileSection } from "@/lib/section-types";

/** Normalize upload URLs — prefix API origin in production when uploads are served from the API host. */
export function resolveMediaUrl(url: string | null | undefined): string | undefined {
  if (!url) return undefined;
  const apiOrigin = import.meta.env.VITE_API_URL ?? "";
  if (url.startsWith("/uploads/")) return `${apiOrigin}${url}`;
  try {
    const parsed = new URL(url);
    if (parsed.pathname.startsWith("/uploads/")) return `${apiOrigin}${parsed.pathname}`;
  } catch {
    // not an absolute URL
  }
  return url;
}

export function publicContactVcardUrl(username: string): string {
  const base = API_URL || (typeof window !== "undefined" ? window.location.origin : "");
  return `${base}/api/public/profile/${encodeURIComponent(username)}/contact.vcf`;
}

export function profileImageUrl(
  profile: { avatar_url?: string | null; display_name?: string | null; username: string },
  fallback?: string | null,
): string | undefined {
  return resolveMediaUrl(profile.avatar_url) ?? resolveMediaUrl(fallback);
}

export function profileInitials(profile: { display_name?: string | null; username: string }): string {
  const name = profile.display_name?.trim() || profile.username;
  const parts = name.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

export async function uploadFile(file: File) {
  const form = new FormData();
  form.append("file", file);
  const { data } = await api.post<{ url: string }>("/upload", form, {
    maxBodyLength: 20 * 1024 * 1024,
    maxContentLength: 20 * 1024 * 1024,
    timeout: 120_000,
  });
  return data.url;
}
