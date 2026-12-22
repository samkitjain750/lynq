export type CardStatus =
  | "uploaded"
  | "processing"
  | "needs_review"
  | "profile_created"
  | "whatsapp_sent"
  | "activated"
  | "failed";

export type ConfidenceLevel = "high" | "medium" | "low";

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
  additional_contacts?: {
    full_name?: string | null;
    designation?: string | null;
    mobile?: string | null;
    office_phone?: string | null;
    whatsapp?: string | null;
    email?: string | null;
  }[] | null;
};

export type CardScannerStats = {
  cards_scanned: number;
  profiles_created: number;
  awaiting_review: number;
  whatsapp_sent: number;
  activated: number;
};

export type CardListItem = {
  id: string;
  status: CardStatus;
  person_name: string | null;
  company_name: string | null;
  profile_url: string | null;
  profile_username?: string | null;
  whatsapp_status: string;
  created_at: string;
};

export type CardRecord = {
  id: string;
  operator_user_id: string;
  status: CardStatus;
  stage: string;
  generated_user_id: string | null;
  profile_username: string | null;
  profile_url: string | null;
  duplicate_match_user_id: string | null;
  whatsapp_status: string;
  whatsapp_phone: string | null;
  error_message: string | null;
  created_at: string;
  person_name: string | null;
  company_name: string | null;
  extracted: {
    data: ExtractedContactData;
    confidence: Partial<Record<keyof ExtractedContactData, ConfidenceLevel>> | null;
    conflicts: { field: string; ocr_value: string | null; qr_value: string | null; message?: string }[] | null;
    qr_data: Record<string, string> | null;
    design: Record<string, string> | null;
  } | null;
  images: { id: string; side: "front" | "back"; original_url: string; processed_url: string | null }[];
  logos: {
    id: string;
    original_url: string;
    cleaned_url: string | null;
    is_selected: boolean;
    is_primary: boolean;
    label: string | null;
  }[];
  processing_logs: { stage: string; status: string; message: string | null; created_at: string }[];
  whatsapp_logs: { status: string; wa_url: string | null; created_at: string }[];
};

export type DuplicateMatch = {
  user_id: string;
  username: string;
  display_name: string | null;
  email: string;
  match_reason: string;
  score: number;
};

export const REVIEW_FIELDS: { key: keyof ExtractedContactData; label: string }[] = [
  { key: "full_name", label: "Name" },
  { key: "designation", label: "Designation" },
  { key: "department", label: "Department" },
  { key: "company_name", label: "Company" },
  { key: "mobile", label: "Mobile" },
  { key: "office_phone", label: "Office phone" },
  { key: "whatsapp", label: "WhatsApp" },
  { key: "email", label: "Email" },
  { key: "secondary_email", label: "Secondary email" },
  { key: "website", label: "Website" },
  { key: "linkedin", label: "LinkedIn" },
  { key: "instagram", label: "Instagram" },
  { key: "facebook", label: "Facebook" },
  { key: "twitter", label: "X / Twitter" },
  { key: "youtube", label: "YouTube" },
  { key: "address", label: "Address" },
  { key: "city", label: "City" },
  { key: "state", label: "State" },
  { key: "country", label: "Country" },
  { key: "postal_code", label: "PIN / ZIP" },
  { key: "tagline", label: "Tagline" },
  { key: "company_description", label: "Company description" },
  { key: "additional_text", label: "Other contacts / notes" },
];

export type ScanStep = "front" | "back" | "processing" | "review" | "profile" | "send";

export function resolveResumeStep(card: CardRecord): ScanStep | "complete" {
  if (card.status === "needs_review") return "review";
  if (card.status === "profile_created") return "send";
  if (card.status === "whatsapp_sent" || card.status === "activated") return "complete";
  if (card.status === "processing") return "processing";
  if (card.extracted?.data && (card.status === "failed" || card.status === "uploaded")) return "review";
  return "front";
}
