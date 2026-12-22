export const DEFAULT_COUNTRY_CODE = "91";

export type CountryDialCode = {
  code: string;
  dial: string;
  name: string;
  flag: string;
};

/** Common dial codes — India first (default). Sorted by code length for parsing. */
export const COUNTRY_DIAL_CODES: CountryDialCode[] = [
  { code: "91", dial: "+91", name: "India", flag: "🇮🇳" },
  { code: "1", dial: "+1", name: "United States / Canada", flag: "🇺🇸" },
  { code: "44", dial: "+44", name: "United Kingdom", flag: "🇬🇧" },
  { code: "971", dial: "+971", name: "UAE", flag: "🇦🇪" },
  { code: "966", dial: "+966", name: "Saudi Arabia", flag: "🇸🇦" },
  { code: "65", dial: "+65", name: "Singapore", flag: "🇸🇬" },
  { code: "61", dial: "+61", name: "Australia", flag: "🇦🇺" },
  { code: "49", dial: "+49", name: "Germany", flag: "🇩🇪" },
  { code: "33", dial: "+33", name: "France", flag: "🇫🇷" },
  { code: "92", dial: "+92", name: "Pakistan", flag: "🇵🇰" },
  { code: "880", dial: "+880", name: "Bangladesh", flag: "🇧🇩" },
  { code: "977", dial: "+977", name: "Nepal", flag: "🇳🇵" },
  { code: "94", dial: "+94", name: "Sri Lanka", flag: "🇱🇰" },
  { code: "62", dial: "+62", name: "Indonesia", flag: "🇮🇩" },
  { code: "60", dial: "+60", name: "Malaysia", flag: "🇲🇾" },
  { code: "63", dial: "+63", name: "Philippines", flag: "🇵🇭" },
  { code: "81", dial: "+81", name: "Japan", flag: "🇯🇵" },
  { code: "82", dial: "+82", name: "South Korea", flag: "🇰🇷" },
  { code: "86", dial: "+86", name: "China", flag: "🇨🇳" },
  { code: "852", dial: "+852", name: "Hong Kong", flag: "🇭🇰" },
  { code: "55", dial: "+55", name: "Brazil", flag: "🇧🇷" },
  { code: "52", dial: "+52", name: "Mexico", flag: "🇲🇽" },
  { code: "27", dial: "+27", name: "South Africa", flag: "🇿🇦" },
  { code: "234", dial: "+234", name: "Nigeria", flag: "🇳🇬" },
  { code: "254", dial: "+254", name: "Kenya", flag: "🇰🇪" },
  { code: "20", dial: "+20", name: "Egypt", flag: "🇪🇬" },
  { code: "90", dial: "+90", name: "Turkey", flag: "🇹🇷" },
  { code: "7", dial: "+7", name: "Russia", flag: "🇷🇺" },
  { code: "39", dial: "+39", name: "Italy", flag: "🇮🇹" },
  { code: "34", dial: "+34", name: "Spain", flag: "🇪🇸" },
  { code: "31", dial: "+31", name: "Netherlands", flag: "🇳🇱" },
  { code: "41", dial: "+41", name: "Switzerland", flag: "🇨🇭" },
  { code: "46", dial: "+46", name: "Sweden", flag: "🇸🇪" },
  { code: "47", dial: "+47", name: "Norway", flag: "🇳🇴" },
  { code: "45", dial: "+45", name: "Denmark", flag: "🇩🇰" },
  { code: "48", dial: "+48", name: "Poland", flag: "🇵🇱" },
  { code: "351", dial: "+351", name: "Portugal", flag: "🇵🇹" },
  { code: "353", dial: "+353", name: "Ireland", flag: "🇮🇪" },
  { code: "64", dial: "+64", name: "New Zealand", flag: "🇳🇿" },
  { code: "66", dial: "+66", name: "Thailand", flag: "🇹🇭" },
  { code: "84", dial: "+84", name: "Vietnam", flag: "🇻🇳" },
  { code: "972", dial: "+972", name: "Israel", flag: "🇮🇱" },
  { code: "974", dial: "+974", name: "Qatar", flag: "🇶🇦" },
  { code: "965", dial: "+965", name: "Kuwait", flag: "🇰🇼" },
  { code: "973", dial: "+973", name: "Bahrain", flag: "🇧🇭" },
  { code: "968", dial: "+968", name: "Oman", flag: "🇴🇲" },
  { code: "93", dial: "+93", name: "Afghanistan", flag: "🇦🇫" },
  { code: "54", dial: "+54", name: "Argentina", flag: "🇦🇷" },
  { code: "57", dial: "+57", name: "Colombia", flag: "🇨🇴" },
  { code: "56", dial: "+56", name: "Chile", flag: "🇨🇱" },
];

const CODES_BY_LENGTH = [...COUNTRY_DIAL_CODES].sort((a, b) => b.code.length - a.code.length);

export function getCountryDialCode(code: string): CountryDialCode | undefined {
  return COUNTRY_DIAL_CODES.find((c) => c.code === code);
}

export function getDefaultCountryDialCode(): CountryDialCode {
  return getCountryDialCode(DEFAULT_COUNTRY_CODE) ?? COUNTRY_DIAL_CODES[0];
}
