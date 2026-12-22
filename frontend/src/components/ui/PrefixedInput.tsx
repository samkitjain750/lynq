import { cn } from "@/lib/utils";

type Props = {
  prefix: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  onKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  placeholder?: string;
  className?: string;
  id?: string;
  name?: string;
  autoFocus?: boolean;
  autoComplete?: string;
  required?: boolean;
  /** Light = default card; dark = hero / marketing surfaces */
  theme?: "light" | "dark";
  size?: "default" | "auth";
  /** Visual separator between prefix and input (e.g. "|") */
  separator?: string;
};

export function PrefixedInput({
  prefix,
  value,
  onChange,
  onBlur,
  onKeyDown,
  placeholder,
  className,
  id,
  name,
  autoFocus,
  autoComplete,
  required,
  theme = "light",
  size = "default",
  separator,
}: Props) {
  const isDark = theme === "dark";

  return (
    <div
      className={cn(
        "flex w-full min-w-0 items-stretch overflow-hidden border",
        size === "auth"
          ? "h-[52px] rounded-[14px]"
          : "h-16 min-h-16 rounded-[14px] lg:h-11 lg:min-h-0 lg:rounded-xl",
        "focus-within:ring-1 focus-within:ring-inset focus-within:ring-ring",
        isDark
          ? "border-white/10 bg-white/5 backdrop-blur-md"
          : "border-input bg-card",
        className,
      )}
    >
      <span
        className={cn(
          "flex max-w-[52%] shrink-0 items-center self-stretch truncate border-r px-2.5 text-sm font-medium lg:max-w-none lg:whitespace-nowrap lg:px-3",
          size === "auth" && "text-sm",
          isDark
            ? "border-white/10 bg-white/5 text-[#94A3B8]"
            : "border-input bg-muted/50 text-muted-foreground",
        )}
        title={prefix}
      >
        {prefix}
      </span>
      {separator ? (
        <span
          className={cn(
            "flex shrink-0 items-center px-1 text-sm",
            isDark ? "text-[#64748B]" : "text-muted-foreground",
          )}
          aria-hidden
        >
          {separator}
        </span>
      ) : null}
      <input
        id={id}
        name={name}
        className={cn(
          "h-full min-h-0 min-w-0 flex-1 bg-transparent px-3 text-base outline-none focus-visible:ring-0 lg:text-sm",
          size === "auth" && "text-base",
          isDark ? "text-white placeholder:text-[#64748B]" : "text-foreground placeholder:text-muted-foreground",
        )}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        autoFocus={autoFocus}
        autoComplete={autoComplete}
        required={required}
      />
    </div>
  );
}
