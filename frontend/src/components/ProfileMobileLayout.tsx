import { Link } from "react-router-dom";
import { Share2 } from "lucide-react";
import { BRAND, resolveBrandLogo } from "@/lib/branding";
import { isThemeBackgroundDark, themeBackgroundStyle } from "@/lib/theme-background";
import { fontCssFamily } from "@/lib/google-fonts";
import type { ThemeLike } from "@/lib/theme-styles";
import { cn } from "@/lib/utils";
import { ProfileDesktopQr, type ShowcaseQrPayload } from "@/components/ProfileDesktopQr";

type Props = {
  theme: ThemeLike;
  onShare?: () => void;
  /** When true, fills parent (phone frame). When false, full viewport (live profile). */
  framed?: boolean;
  /** Linktree-style centered card + QR on large screens (public profile only). */
  desktopChrome?: boolean;
  username?: string;
  showcaseQr?: ShowcaseQrPayload | null;
  children: React.ReactNode;
};

export function ProfileMobileLayout({
  theme,
  onShare,
  framed = false,
  desktopChrome = false,
  username,
  showcaseQr,
  children,
}: Props) {
  const shellStyle = {
    ...themeBackgroundStyle(theme),
    color: theme.text_color,
    fontFamily: fontCssFamily(theme.font_family),
  };

  const darkBg = isThemeBackgroundDark(theme);
  const brandLogo = resolveBrandLogo(theme.brand_logo, darkBg);
  const logoClass = brandLogo.full
    ? "h-7 w-auto max-w-[7.5rem] bg-transparent object-contain sm:h-8"
    : "h-7 w-7 bg-transparent object-contain sm:h-8 sm:w-8";

  const useDesktopChrome = desktopChrome && !framed;
  const profileUrl =
    typeof window !== "undefined" && username
      ? `${window.location.origin}/${username}`
      : "";

  const logoImg = (
    <img src={brandLogo.src} alt={framed ? "" : BRAND.name} className={logoClass} aria-hidden={framed || undefined} />
  );

  const card = (
    <div
      className={cn(
        "relative flex w-full flex-col",
        framed
          ? "min-h-0 flex-1 overflow-hidden"
          : useDesktopChrome
            ? "min-h-dvh flex-1 lg:h-[min(90vh,880px)] lg:min-h-0 lg:w-full lg:max-w-md lg:flex-none lg:overflow-hidden lg:rounded-[2rem] lg:shadow-2xl"
            : "min-h-dvh flex-1",
      )}
      style={shellStyle}
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20">
        <div
          className="absolute inset-x-0 top-0 h-24"
          aria-hidden
          style={{
            background: darkBg
              ? "linear-gradient(to bottom, rgba(0,0,0,0.72) 0%, rgba(0,0,0,0.35) 55%, transparent 100%)"
              : "linear-gradient(to bottom, rgba(255,255,255,0.92) 0%, rgba(255,255,255,0.5) 55%, transparent 100%)",
          }}
        />
        <div className="relative flex items-center justify-between px-4 pb-2 pt-4">
          {!framed ? (
            <Link
              to="/"
              className="pointer-events-auto relative z-10 inline-flex"
              aria-label={`${BRAND.name} home`}
            >
              {logoImg}
            </Link>
          ) : (
            <span className="pointer-events-auto relative z-10 inline-flex">
              {logoImg}
            </span>
          )}
          {onShare && (
            <button
              type="button"
              onClick={onShare}
              className="pointer-events-auto relative z-10 flex h-8 w-8 items-center justify-center rounded-full backdrop-blur-sm transition hover:opacity-90"
              style={{ background: darkBg ? "rgba(255,255,255,0.18)" : "rgba(0,0,0,0.35)" }}
              aria-label="Share profile"
            >
              <Share2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      <div
        className={cn(
          "lynq-profile-scroll mx-auto flex w-full max-w-md flex-1 flex-col overflow-x-hidden overflow-y-auto",
        )}
        style={{ scrollPaddingTop: "4.5rem" }}
      >
        <div className="flex-1">{children}</div>
      </div>
    </div>
  );

  if (framed) {
    return card;
  }

  if (useDesktopChrome) {
    return (
      <div className="relative flex min-h-dvh flex-col lg:items-center lg:justify-center lg:bg-[#1a1a1a] lg:px-6 lg:py-10">
        {username && profileUrl ? (
          <ProfileDesktopQr profileUrl={profileUrl} showcaseQr={showcaseQr} />
        ) : null}
        {card}
      </div>
    );
  }

  return card;
}
