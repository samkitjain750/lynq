export type CardSide = "front" | "back";

export type CardStatus =
  | "uploaded"
  | "processing"
  | "needs_review"
  | "profile_created"
  | "whatsapp_sent"
  | "activated"
  | "failed";

export type CardStage =
  | "upload"
  | "image_processing"
  | "ocr"
  | "extraction"
  | "qr_detection"
  | "logo_detection"
  | "merge"
  | "validation"
  | "review"
  | "profile_creation"
  | "account_provisioning"
  | "whatsapp"
  | "complete";

export type ConfidenceLevel = "high" | "medium" | "low";

export type AdditionalContact = {
  full_name?: string | null;
  designation?: string | null;
  mobile?: string | null;
  office_phone?: string | null;
  whatsapp?: string | null;
  email?: string | null;
};

export type ExtractedContactData = {
  first_name?: string | null;
  middle_name?: string | null;
  last_name?: string | null;
  full_name?: string | null;
  designation?: string | null;
  department?: string | null;
  company_name?: string | null;
  company_description?: string | null;
  industry?: string | null;
  mobile?: string | null;
  office_phone?: string | null;
  whatsapp?: string | null;
  email?: string | null;
  secondary_email?: string | null;
  website?: string | null;
  instagram?: string | null;
  facebook?: string | null;
  linkedin?: string | null;
  twitter?: string | null;
  youtube?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  postal_code?: string | null;
  tagline?: string | null;
  services?: string[] | null;
  additional_text?: string | null;
  bio?: string | null;
  /** Other people listed on the card (each with their own phone/email). */
  additional_contacts?: AdditionalContact[] | null;
};

export type FieldConfidence = Partial<Record<keyof ExtractedContactData, ConfidenceLevel>>;

export type FieldConflict = {
  field: keyof ExtractedContactData | string;
  ocr_value: string | null;
  qr_value: string | null;
  message?: string;
};

export type CardDesignAnalysis = {
  primary_color?: string;
  secondary_color?: string;
  accent_color?: string;
  style?: string;
  template_id?: string;
  preset?: string;
};

export type LogoCandidate = {
  id?: string;
  original_url: string;
  cleaned_url?: string | null;
  bbox?: { x: number; y: number; width: number; height: number } | null;
  label?: string | null;
  is_primary?: boolean;
};

export type DuplicateMatch = {
  user_id: string;
  username: string;
  display_name: string | null;
  email: string;
  match_reason: string;
  score: number;
};

export type WhatsAppDeliveryResult = {
  status: "sent" | "pending_manual" | "failed";
  wa_url?: string;
  message: string;
  provider?: string;
  error?: string;
};
