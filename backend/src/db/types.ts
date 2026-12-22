export type UserRow = {
  id: string;
  username: string;
  username_changed_at: Date | null;
  email: string;
  password: string;
  display_name: string | null;
  bio: string | null;
  avatar_url: string | null;
  showcase_qr_id: string | null;
  showcase_qr_caption: string | null;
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
  contact_card_data: unknown;
  date_of_birth: Date | null;
  verified: number;
  suspended: number;
  custom_domain: string | null;
  role: string | null;
  must_change_password: number;
  password_changed_at: Date | null;
  created_by_partner_id: string | null;
  created_at: Date;
  updated_at: Date;
};

export type LinkRow = {
  id: string;
  user_id: string;
  title: string;
  url: string;
  thumbnail: string | null;
  thumbnail_fit: string;
  maps_display: string;
  slug: string | null;
  description: string | null;
  position: number;
  active: number;
  featured: number;
  click_count: number;
  scheduled_at: Date | null;
  scheduled_end_at: Date | null;
  schedule_weekdays: number[] | string | null;
  schedule_daily_start: string | Date | null;
  schedule_daily_end: string | Date | null;
  created_at: Date;
  updated_at: Date;
};

export type SocialLinkRow = {
  id: string;
  user_id: string;
  platform: string;
  url: string;
  position: number;
  active: number;
  created_at: Date;
};

export type ThemeRow = {
  id: string;
  user_id: string;
  preset: string;
  template_id: string;
  background_color: string;
  background_gradient: string | null;
  background_image: string | null;
  background_position: string | null;
  button_style: string;
  button_radius: number;
  button_shadow: string;
  button_color: string;
  button_text_color: string;
  font_family: string;
  text_color: string;
  avatar_shape: string;
  brand_logo: string | null;
  show_footer: number;
  show_forms: number;
  show_contact_card: number;
  updated_at: Date;
};

export type ProfileSectionRow = {
  id: string;
  user_id: string;
  section_type: string;
  position: number;
  visible: number;
  title: string | null;
  config: unknown;
  created_at: Date;
  updated_at: Date;
};

export type SavedThemeRow = {
  id: string;
  user_id: string;
  name: string;
  background_color: string;
  background_gradient: string | null;
  background_image: string | null;
  background_position: string | null;
  button_style: string;
  button_radius: number;
  button_shadow: string;
  button_color: string;
  button_text_color: string;
  font_family: string;
  text_color: string;
  avatar_shape: string;
  brand_logo: string | null;
  created_at: Date;
};

export type RefreshTokenRow = {
  id: string;
  token: string;
  user_id: string;
  expires_at: Date;
  created_at: Date;
};

export type SubscribeSettingsRow = {
  id: string;
  user_id: string;
  enabled: number;
  title: string;
  description: string | null;
  button_text: string;
  updated_at: Date;
};

export type SubscriberRow = {
  id: string;
  user_id: string;
  email: string;
  created_at: Date;
};
