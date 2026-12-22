import type { LinkRow, ProfileSectionRow, SavedThemeRow, SocialLinkRow, SubscribeSettingsRow, SubscriberRow, ThemeRow, UserRow } from "./types.js";
import { normalizeMediaUrl } from "../lib/media.js";
import { parseContactCardData } from "../lib/contact-card-data.js";
import { parseWeekdays, formatTimeForApi } from "../lib/link-visibility.js";
import { canChangeUsername, usernameChangeAvailableAt } from "../lib/username-change.js";
import { userHasCardScannerAccess } from "../lib/card-scanner-access.js";

export function formatUser(u: UserRow) {
  const availableAt = usernameChangeAvailableAt(u);
  return {
    id: u.id,
    username: u.username,
    email: u.email,
    display_name: u.display_name,
    bio: u.bio,
    avatar_url: normalizeMediaUrl(u.avatar_url),
    showcase_qr_id: u.showcase_qr_id ?? null,
    showcase_qr_caption: u.showcase_qr_caption ?? null,
    category: u.category,
    contact_email: u.contact_email,
    contact_phone: u.contact_phone,
    contact_work_phone: u.contact_work_phone,
    contact_work_email: u.contact_work_email,
    contact_company: u.contact_company,
    contact_website: u.contact_website,
    contact_tagline: u.contact_tagline,
    contact_department: u.contact_department,
    contact_industry: u.contact_industry,
    contact_address_line1: u.contact_address_line1,
    contact_address_line2: u.contact_address_line2,
    contact_city: u.contact_city,
    contact_state: u.contact_state,
    contact_postal_code: u.contact_postal_code,
    contact_country: u.contact_country,
    contact_card_data: parseContactCardData(u.contact_card_data),
    verified: Boolean(u.verified),
    custom_domain: u.custom_domain,
    role: u.role ?? "owner",
    must_change_password: Boolean(u.must_change_password),
    username_changed_at: u.username_changed_at ? new Date(u.username_changed_at).toISOString() : null,
    username_change_available_at: availableAt?.toISOString() ?? null,
    can_change_username: canChangeUsername(u),
    date_of_birth: u.date_of_birth ? new Date(u.date_of_birth).toISOString().slice(0, 10) : null,
    created_at: u.created_at,
  };
}

export function formatAuthUser(u: UserRow) {
  return {
    ...formatUser(u),
    card_scanner_access: userHasCardScannerAccess(u),
  };
}

export function formatLink(l: LinkRow) {
  return {
    id: l.id,
    user_id: l.user_id,
    title: l.title,
    url: l.url,
    thumbnail: normalizeMediaUrl(l.thumbnail),
    thumbnail_fit: l.thumbnail_fit === "cover" ? "cover" : "contain",
    maps_display: l.maps_display === "button" ? "button" : "embed",
    slug: l.slug,
    description: l.description,
    position: l.position,
    active: Boolean(l.active),
    featured: Boolean(l.featured),
    click_count: l.click_count,
    scheduled_at: l.scheduled_at ? new Date(l.scheduled_at).toISOString() : null,
    scheduled_end_at: l.scheduled_end_at ? new Date(l.scheduled_end_at).toISOString() : null,
    schedule_weekdays: parseWeekdays(l.schedule_weekdays),
    schedule_daily_start: formatTimeForApi(l.schedule_daily_start)?.slice(0, 5) ?? null,
    schedule_daily_end: formatTimeForApi(l.schedule_daily_end)?.slice(0, 5) ?? null,
    created_at: l.created_at,
  };
}

export function formatSocial(s: SocialLinkRow) {
  return {
    id: s.id,
    user_id: s.user_id,
    platform: s.platform,
    url: s.url,
    position: s.position,
    active: Boolean(s.active),
    created_at: s.created_at,
  };
}

export function formatTheme(t: ThemeRow) {
  return {
    user_id: t.user_id,
    preset: t.preset,
    template_id: t.template_id ?? "blank_profile",
    background_color: t.background_color,
    background_gradient: t.background_gradient,
    background_image: normalizeMediaUrl(t.background_image),
    background_position: t.background_position ?? "50% 50%",
    button_style: t.button_style,
    button_radius: t.button_radius,
    button_shadow: t.button_shadow,
    button_color: t.button_color,
    button_text_color: t.button_text_color,
    font_family: t.font_family,
    text_color: t.text_color,
    avatar_shape: t.avatar_shape,
    brand_logo: t.brand_logo ?? null,
    show_footer: t.show_footer !== 0,
    show_forms: t.show_forms !== 0,
    show_contact_card: (t.show_contact_card ?? 1) !== 0,
  };
}

export function formatSavedTheme(t: SavedThemeRow) {
  return {
    id: t.id,
    name: t.name,
    background_color: t.background_color,
    background_gradient: t.background_gradient,
    background_image: normalizeMediaUrl(t.background_image),
    background_position: t.background_position ?? "50% 50%",
    button_style: t.button_style,
    button_radius: t.button_radius,
    button_shadow: t.button_shadow,
    button_color: t.button_color,
    button_text_color: t.button_text_color,
    font_family: t.font_family,
    text_color: t.text_color,
    avatar_shape: t.avatar_shape,
    brand_logo: t.brand_logo ?? null,
    created_at: t.created_at,
  };
}

export function formatPublicTheme(t: ThemeRow) {
  return {
    template_id: t.template_id ?? "blank_profile",
    background_color: t.background_color,
    background_gradient: t.background_gradient,
    background_image: normalizeMediaUrl(t.background_image),
    background_position: t.background_position ?? "50% 50%",
    button_style: t.button_style,
    button_radius: t.button_radius,
    button_shadow: t.button_shadow,
    button_color: t.button_color,
    button_text_color: t.button_text_color,
    font_family: t.font_family,
    text_color: t.text_color,
    avatar_shape: t.avatar_shape,
    brand_logo: t.brand_logo ?? null,
    show_footer: t.show_footer !== 0,
    show_forms: t.show_forms !== 0,
    show_contact_card: (t.show_contact_card ?? 1) !== 0,
  };
}

export function formatSubscribeSettings(s: SubscribeSettingsRow) {
  return {
    enabled: Boolean(s.enabled),
    title: s.title,
    description: s.description,
    button_text: s.button_text,
  };
}

export function formatProfileSection(row: ProfileSectionRow) {
  let config: Record<string, unknown> | null = null;
  if (row.config) {
    try {
      config = typeof row.config === "string" ? JSON.parse(row.config) : (row.config as Record<string, unknown>);
    } catch {
      config = null;
    }
  }
  return {
    id: row.id,
    section_type: row.section_type,
    position: row.position,
    visible: row.visible !== 0,
    title: row.title,
    config,
  };
}

export function formatSubscriber(s: SubscriberRow) {
  return {
    id: s.id,
    email: s.email,
    created_at: s.created_at,
  };
}
