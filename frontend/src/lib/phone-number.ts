import { COUNTRY_DIAL_CODES, DEFAULT_COUNTRY_CODE } from "@/lib/country-codes";

const CODES_BY_LENGTH = [...COUNTRY_DIAL_CODES].sort((a, b) => b.code.length - a.code.length);

export function digitsOnly(value: string): string {
  return value.replace(/\D/g, "");
}

/** Strip a leading country dial code from a national number (paste / double-prefix repair). */
export function stripLeadingCountryCode(national: string, countryCode: string): string {
  let nat = digitsOnly(national);
  const cc = digitsOnly(countryCode);
  if (!cc || !nat.startsWith(cc)) return nat;
  // Only strip when the remainder still looks like a phone number (avoid eating "91…" local ambiguity on short input)
  if (nat.length - cc.length >= 6) {
    nat = nat.slice(cc.length);
    // Repair values that already had the dial code stored twice
    if (nat.startsWith(cc) && nat.length - cc.length >= 6) {
      nat = nat.slice(cc.length);
    }
  }
  return nat;
}

export function combineInternationalNumber(countryCode: string, national: string): string {
  const cc = digitsOnly(countryCode) || DEFAULT_COUNTRY_CODE;
  const nat = stripLeadingCountryCode(national, cc);
  if (!nat) return "";
  return `${cc}${nat}`;
}

export function splitInternationalNumber(
  raw: string,
  defaultCountry = DEFAULT_COUNTRY_CODE,
): { countryCode: string; national: string } {
  const digits = digitsOnly(raw);
  if (!digits) return { countryCode: defaultCountry, national: "" };

  for (const country of CODES_BY_LENGTH) {
    if (digits.startsWith(country.code) && digits.length > country.code.length + 4) {
      return {
        countryCode: country.code,
        national: stripLeadingCountryCode(digits.slice(country.code.length), country.code),
      };
    }
  }

  if (defaultCountry === "91" && digits.length === 10 && /^[6-9]/.test(digits)) {
    return { countryCode: "91", national: digits };
  }

  return {
    countryCode: defaultCountry,
    national: stripLeadingCountryCode(digits, defaultCountry),
  };
}
