/** Feature flags for additive platform modules. All default OFF. */
export type FeatureFlag =
  | "partnerPortal"
  | "commissionLedger"
  | "crm"
  | "qrV2"
  | "billing"
  | "cardScanner";

const ENV_MAP: Record<FeatureFlag, string> = {
  partnerPortal: "ENABLE_PARTNER_PORTAL",
  commissionLedger: "ENABLE_COMMISSION_LEDGER",
  crm: "ENABLE_CRM",
  qrV2: "ENABLE_QR_V2",
  billing: "ENABLE_BILLING",
  cardScanner: "ENABLE_CARD_SCANNER",
};

function envBool(key: string): boolean {
  const v = process.env[key]?.toLowerCase();
  return v === "1" || v === "true" || v === "yes";
}

export function isFeatureEnabled(flag: FeatureFlag): boolean {
  return envBool(ENV_MAP[flag]);
}

export function enabledFeatures(): FeatureFlag[] {
  return (Object.keys(ENV_MAP) as FeatureFlag[]).filter(isFeatureEnabled);
}
