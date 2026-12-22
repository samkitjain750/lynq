import { Link } from "react-router-dom";
import { BRAND } from "@/lib/branding";
import { cn } from "@/lib/utils";

type LogoVariant = "icon" | "horizontal" | "horizontalLight" | "vertical" | "full";
/** `light` = light background (colored logo). `dark` = dark background (white logo). */
type Theme = "dark" | "light" | "auto";

type Props = {
  variant?: LogoVariant;
  theme?: Theme;
  className?: string;
  iconClassName?: string;
  showWordmark?: boolean;
  wordmarkClassName?: string;
  to?: string;
};

export function LynqLogo({
  variant = "icon",
  theme = "auto",
  className,
  iconClassName,
  showWordmark = false,
  wordmarkClassName: _wordmarkClassName,
  to,
}: Props) {
  const useFullLogo =
    variant === "full" ||
    variant === "horizontal" ||
    variant === "horizontalLight" ||
    variant === "vertical" ||
    showWordmark;

  const onDarkBg = theme === "dark";
  const src = useFullLogo
    ? onDarkBg
      ? BRAND.logo.full
      : BRAND.logo.fullOnLight
    : onDarkBg
      ? BRAND.logo.icon
      : BRAND.logo.iconOnLight;
  const alt = BRAND.name;

  const content = (
    <img
      src={src}
      alt={alt}
      className={cn(
        "w-auto bg-transparent object-contain",
        useFullLogo ? "h-8" : "h-8 w-8",
        useFullLogo ? className : cn("h-8 w-8", iconClassName, className),
      )}
    />
  );

  if (to) {
    return (
      <Link to={to} className="inline-flex items-center">
        {content}
      </Link>
    );
  }

  return <span className="inline-flex items-center">{content}</span>;
}

/** @deprecated Use LynqLogo */
export const LinklyLogo = LynqLogo;
