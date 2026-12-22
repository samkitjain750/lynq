import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { COUNTRY_DIAL_CODES, getCountryDialCode, getDefaultCountryDialCode } from "@/lib/country-codes";
import {
  combineInternationalNumber,
  digitsOnly,
  splitInternationalNumber,
  stripLeadingCountryCode,
} from "@/lib/phone-number";
import { cn } from "@/lib/utils";

type Props = {
  /** Full international digits, e.g. 919876543210 */
  value: string;
  onChange: (fullDigits: string) => void;
  variant?: "whatsapp" | "tel";
  placeholder?: string;
  className?: string;
  autoFocus?: boolean;
  onKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  onBlur?: () => void;
};

export function PhoneNumberInput({
  value,
  onChange,
  variant = "whatsapp",
  placeholder = "9876543210",
  className,
  autoFocus,
  onKeyDown,
  onBlur,
}: Props) {
  const initial = splitInternationalNumber(value);
  const [countryCode, setCountryCode] = useState(initial.countryCode);
  const [national, setNational] = useState(initial.national);
  /** Last value we emitted — ignore echo sync so country picks never snap back. */
  const lastEmittedRef = useRef(digitsOnly(value));
  const countryCodeRef = useRef(countryCode);
  countryCodeRef.current = countryCode;

  const selectedCountry = getCountryDialCode(countryCode) ?? getDefaultCountryDialCode();
  const leftPrefix = variant === "whatsapp" ? "wa.me/" : "tel:";

  useEffect(() => {
    const incoming = digitsOnly(value);
    if (incoming === lastEmittedRef.current) return;
    lastEmittedRef.current = incoming;
    const next = splitInternationalNumber(value, countryCodeRef.current);
    setCountryCode(next.countryCode);
    setNational(next.national);
  }, [value]);

  function emit(code: string, nat: string) {
    const full = combineInternationalNumber(code, nat);
    lastEmittedRef.current = digitsOnly(full);
    onChange(full);
  }

  function updateCountry(code: string) {
    setCountryCode(code);
    emit(code, national);
  }

  function updateNational(next: string) {
    const cleaned = stripLeadingCountryCode(digitsOnly(next), countryCode);
    setNational(cleaned);
    emit(countryCode, cleaned);
  }

  return (
    <div
      className={cn(
        "flex w-full min-w-0 items-stretch rounded-[14px] border border-input bg-card focus-within:ring-1 focus-within:ring-inset focus-within:ring-ring lg:h-11 lg:rounded-xl",
        className,
      )}
    >
      <span
        className="flex shrink-0 items-center self-stretch rounded-l-[14px] border-r border-input bg-muted/50 px-2.5 text-sm font-medium text-muted-foreground lg:rounded-l-xl lg:px-3"
        title={leftPrefix}
      >
        {leftPrefix}
      </span>

      <div className="relative shrink-0 border-r border-input">
        <span
          className="pointer-events-none flex h-full min-h-11 items-center gap-1 bg-muted/30 px-2.5 text-sm font-medium text-foreground lg:min-h-0 lg:px-2"
          aria-hidden
        >
          <span className="text-base leading-none">{selectedCountry.flag}</span>
          <span>{selectedCountry.dial}</span>
          <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
        </span>
        <select
          aria-label="Country calling code"
          value={countryCode}
          onChange={(e) => updateCountry(e.target.value)}
          className="absolute inset-0 cursor-pointer opacity-0"
        >
          {COUNTRY_DIAL_CODES.map((country) => (
            <option key={country.code} value={country.code}>
              {country.flag} {country.name} ({country.dial})
            </option>
          ))}
        </select>
      </div>

      <input
        type="tel"
        inputMode="numeric"
        className="h-full min-h-11 min-w-0 flex-1 rounded-r-[14px] bg-transparent px-3 text-base outline-none focus-visible:ring-0 lg:min-h-0 lg:rounded-r-xl lg:text-sm"
        value={national}
        onChange={(e) => updateNational(e.target.value)}
        onKeyDown={onKeyDown}
        onBlur={onBlur}
        placeholder={placeholder}
        autoFocus={autoFocus}
        autoComplete="tel-national"
      />
    </div>
  );
}
