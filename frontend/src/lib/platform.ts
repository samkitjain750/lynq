export type PlatformFeature =
  | "partnerPortal"
  | "commissionLedger"
  | "crm"
  | "qrV2"
  | "billing"
  | "cardScanner";

export type PartnerProfile = {
  id: string;
  referral_code: string;
  display_name: string | null;
  active: boolean;
  business_count?: number;
};

export type PartnerBusiness = {
  id: string;
  business_user_id: string;
  referral_code_used: string | null;
  created_at: string;
  username: string;
  display_name: string | null;
  email: string;
};

export type ProvisionedBusiness = {
  user: { id: string; username: string; email: string; display_name: string | null };
  login_email: string;
  temporary_password: string;
  profile_url: string;
  business_user_id?: string;
  username?: string;
};

export type CommissionEntry = {
  id: string;
  partner_id: string;
  business_user_id: string;
  event_type: string;
  amount_cents: number;
  currency: string;
  status: string;
  reference_id: string | null;
  notes: string | null;
  created_at: string;
};

export type CommissionSummary = {
  total_cents: number;
  pending_cents: number;
  paid_cents: number;
  entry_count: number;
};

export type CrmLead = {
  id: string;
  business_user_id: string;
  name: string;
  phone: string | null;
  email: string | null;
  message: string | null;
  status: string;
  source: string;
  created_at: string;
  updated_at: string;
};

export type QrAsset = {
  id: string;
  user_id: string;
  qr_type: string;
  label: string | null;
  target_path: string;
  /** Designer styles JSON string, when saved from QR Studio Designer. */
  design_json?: string | null;
  scan_count: number;
  created_at: string;
};

export type SubscriptionPlan = {
  id: string;
  slug: string;
  name: string;
  price_cents: number;
  currency: string;
  interval_months: number;
  features_json: string[] | null;
  active: number;
};

export type UserSubscription = {
  id: string;
  user_id: string;
  plan_id: string;
  status: string;
  starts_at: string;
  ends_at: string | null;
  plan_slug: string;
  plan_name: string;
};

export function formatMoney(cents: number, currency = "INR") {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency }).format(cents / 100);
}

export function qrScanUrl(qrId: string) {
  const base = import.meta.env.VITE_API_URL ?? "";
  return `${base}/api/public/qr/${qrId}`;
}
