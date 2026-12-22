import { useEffect, useState } from "react";
import { MapPin } from "lucide-react";
import { isSafePublicUrl } from "@/lib/safe-url";
import { mapsDirectionsUrl, mapsEmbedUrl, sanitizeMapsUrl } from "@/lib/maps-link";
import { buttonIconColor, themeButtonStyle, type ThemeLike } from "@/lib/theme-styles";
import { cn } from "@/lib/utils";

type Props = {
  title: string;
  url: string;
  theme: ThemeLike;
  compact?: boolean;
  deviceMockup?: boolean;
  onClick?: () => void;
};

const resolveCache = new Map<string, string>();

function needsMapsResolve(url: string): boolean {
  const u = sanitizeMapsUrl(url).toLowerCase();
  return /maps\.app\.goo\.gl|goo\.gl\/maps|g\.page\//i.test(u);
}

async function resolveShortMapsUrl(url: string): Promise<string | null> {
  const key = sanitizeMapsUrl(url);
  const cached = resolveCache.get(key);
  if (cached) return cached;
  try {
    const apiBase = (import.meta.env.VITE_API_URL ?? "").replace(/\/$/, "");
    const res = await fetch(`${apiBase}/api/public/maps/resolve?url=${encodeURIComponent(key)}`);
    if (!res.ok) return null;
    const data = (await res.json()) as { url?: string };
    if (!data.url) return null;
    resolveCache.set(key, data.url);
    return data.url;
  } catch {
    return null;
  }
}

function mapFrameStyle(theme: ThemeLike) {
  const outline = theme.button_style === "outline";
  return {
    borderRadius: theme.button_radius ?? 12,
    border: outline ? `2px solid ${theme.button_color}` : `1px solid ${theme.text_color}30`,
    overflow: "hidden" as const,
  };
}

export function MapsLinkCard({ title, url, theme, compact, deviceMockup, onClick }: Props) {
  const [resolvedUrl, setResolvedUrl] = useState<string | null>(() =>
    needsMapsResolve(url) ? resolveCache.get(sanitizeMapsUrl(url)) ?? null : sanitizeMapsUrl(url),
  );

  useEffect(() => {
    const sanitized = sanitizeMapsUrl(url);
    if (!needsMapsResolve(sanitized)) {
      setResolvedUrl(sanitized);
      return;
    }
    const cached = resolveCache.get(sanitized);
    if (cached) {
      setResolvedUrl(cached);
      return;
    }
    let cancelled = false;
    void resolveShortMapsUrl(sanitized).then((next) => {
      if (!cancelled) setResolvedUrl(next);
    });
    return () => {
      cancelled = true;
    };
  }, [url]);

  const effectiveUrl = resolvedUrl ?? sanitizeMapsUrl(url);
  const embed = mapsEmbedUrl(effectiveUrl, title);
  const directions = mapsDirectionsUrl(effectiveUrl);
  const safeHref = isSafePublicUrl(directions) ? directions : undefined;
  const iconSize = deviceMockup ? "h-7 w-7" : compact ? "h-8 w-8" : "h-10 w-10";
  const btnClass = cn(
    "relative flex w-full items-center font-semibold transition",
    deviceMockup
      ? "gap-2 px-3 py-2.5 text-xs cursor-default"
      : compact
        ? "gap-2 px-3 py-3 cursor-pointer"
        : "gap-3 px-4 py-3.5 cursor-pointer text-sm",
    !deviceMockup && "hover:scale-[1.02]",
  );
  const btnStyle = themeButtonStyle(theme);
  const iconColor = buttonIconColor(theme);

  const directionsBtn = (
    <>
      <div
        className={cn(iconSize, "flex shrink-0 items-center justify-center overflow-hidden rounded-md bg-white/20")}
        style={{ color: iconColor }}
      >
        <MapPin className={compact ? "h-4 w-4" : "h-5 w-5"} aria-hidden />
      </div>
      <span className="min-w-0 flex-1 px-1 text-center">
        <span className="block break-words leading-snug [overflow-wrap:anywhere]">Get directions</span>
      </span>
      <div className={cn(iconSize, "shrink-0")} aria-hidden />
    </>
  );

  return (
    <div className={cn("w-full", deviceMockup ? "space-y-1.5" : "space-y-2")}>
      <div
        className={cn(
          "relative w-full",
          deviceMockup ? "h-28" : compact ? "h-36" : "h-44",
        )}
        style={mapFrameStyle(theme)}
      >
        {embed ? (
          <iframe
            title={title}
            src={embed}
            className="pointer-events-none absolute inset-0 h-full w-full border-0"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
          />
        ) : (
          <div
            className="flex h-full w-full items-center justify-center"
            style={{ background: `${theme.text_color}08`, color: theme.text_color }}
          >
            <MapPin className={deviceMockup ? "h-6 w-6" : "h-8 w-8"} style={{ color: theme.button_color }} />
          </div>
        )}
      </div>

      {safeHref && !deviceMockup ? (
        <a
          href={safeHref}
          target="_blank"
          rel="noreferrer"
          onClick={onClick}
          className={btnClass}
          style={btnStyle}
        >
          {directionsBtn}
        </a>
      ) : (
        <div className={btnClass} style={btnStyle} aria-hidden={deviceMockup || undefined}>
          {directionsBtn}
        </div>
      )}
    </div>
  );
}
