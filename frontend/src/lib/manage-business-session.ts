export type ManagedBusiness = {
  business_user_id: string;
  username: string;
  display_name: string | null;
};

const STORAGE_KEY = "lynq_manage_business";

export function readManagedBusiness(): ManagedBusiness | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ManagedBusiness;
    if (!parsed?.business_user_id || !parsed?.username) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function writeManagedBusiness(business: ManagedBusiness | null) {
  if (!business) {
    sessionStorage.removeItem(STORAGE_KEY);
  } else {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(business));
  }
}

export function getManageBusinessUserId(): string | null {
  return readManagedBusiness()?.business_user_id ?? null;
}
