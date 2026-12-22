import { Contact, Globe } from "lucide-react";
import { SocialIcon } from "@/components/SocialIcon";
import { MapsLinkCard } from "@/components/MapsLinkCard";
import { resolveMediaUrl, type Link as LinkType } from "@/lib/api";
import { getLinkDestination } from "@/lib/link-url-utils";
import { normalizeLinkUrl } from "@/lib/contact-urls";
import { extractEmailFromLink, resolvePublicLinkUrl, tryOpenGmailApp } from "@/lib/email-link";
import { shouldShowMapsEmbed } from "@/lib/maps-link";
import { isSafePublicUrl } from "@/lib/safe-url";
import { themeButtonStyle, buttonIconColor, type ThemeLike } from "@/lib/theme-styles";

type PreviewLink = Pick<LinkType, "id" | "title" | "thumbnail" | "thumbnail_fit" | "maps_display" | "featured" | "url" | "slug">;

function LinkIconSlot({
  link,
  size,
  compact,
  theme,
}: {
  link: PreviewLink;
  size: string;
  compact?: boolean;
  theme: ThemeLike;
}) {
  const thumb = resolveMediaUrl(link.thumbnail);
  const destination = getLinkDestination(link.url);
  const iconClass = compact ? "h-4 w-4" : "h-5 w-5";
  const iconColor = buttonIconColor(theme);
  const fit = link.thumbnail_fit === "cover" ? "object-cover" : "object-contain";

  if (thumb) {
    return (
      <div className={`${size} shrink-0 overflow-hidden rounded-md bg-white/20`}>
        <img src={thumb} alt="" className={`h-full w-full ${fit}`} />
      </div>
    );
  }
  if (destination?.platformId) {
    return (
      <div
        className={`${size} flex shrink-0 items-center justify-center rounded-md bg-white/20`}
        style={{ color: iconColor }}
      >
        <SocialIcon platform={destination.platformId} className={iconClass} colored={false} />
      </div>
    );
  }
  if (destination) {
    return (
      <div
        className={`${size} flex shrink-0 items-center justify-center rounded-md bg-white/20`}
        style={{ color: iconColor }}
      >
        <Globe className={iconClass} aria-hidden />
      </div>
    );
  }
  return <div className={`${size} shrink-0`} aria-hidden />;
}

export function LinkPreviewButton({
  link,
  theme,
  featured,
  compact,
  deviceMockup,
  username,
  adminPreview,
  onLinkClick,
  icon: Icon,
}: {
  link: PreviewLink;
  theme: ThemeLike;
  featured?: boolean;
  compact?: boolean;
  deviceMockup?: boolean;
  username?: string;
  adminPreview?: boolean;
  onLinkClick?: (linkId: string) => void;
  /** Optional fixed icon (e.g. Save contact) instead of auto-detected link icon */
  icon?: typeof Contact;
}) {
  const size = deviceMockup ? "h-7 w-7" : compact ? "h-8 w-8" : "h-10 w-10";
  const className = `relative flex w-full items-center ${
    deviceMockup ? "gap-2 px-3 py-2.5 text-xs cursor-default" : compact ? "gap-2 px-3 py-3 cursor-pointer" : "gap-3 px-4 py-3.5 cursor-pointer"
  } text-sm font-semibold transition ${username && !adminPreview && !deviceMockup ? "hover:scale-[1.02]" : ""}`;
  const style = themeButtonStyle(theme, featured);
  const iconColor = buttonIconColor(theme);

  const iconSlot = Icon ? (
    <div
      className={`${size} flex shrink-0 items-center justify-center overflow-hidden rounded-md bg-white/20`}
      style={{ color: iconColor }}
    >
      <Icon className={compact ? "h-4 w-4" : "h-5 w-5"} aria-hidden />
    </div>
  ) : (
    <LinkIconSlot link={link} size={size} compact={compact} theme={theme} />
  );

  const inner = (
    <>
      {iconSlot}
      <span className="min-w-0 flex-1 px-1 text-center">
        <span className="block break-words leading-snug [overflow-wrap:anywhere] line-clamp-2">{link.title}</span>
      </span>
      <div className={`${size} shrink-0`} aria-hidden />
    </>
  );

  const click = () => onLinkClick?.(link.id);

  if (shouldShowMapsEmbed(link)) {
    return (
      <MapsLinkCard
        title={link.title}
        url={link.url}
        theme={theme}
        compact={compact}
        deviceMockup={deviceMockup}
        onClick={deviceMockup ? undefined : click}
      />
    );
  }

  if (deviceMockup || !link.url) {
    return (
      <div className={className} style={style}>
        {inner}
      </div>
    );
  }

  const resolvedUrl = resolvePublicLinkUrl(link.url);
  const email = extractEmailFromLink(link.url);
  const isTel = resolvedUrl.toLowerCase().startsWith("tel:");
  const isMailto = Boolean(email);
  const safeHref = isSafePublicUrl(resolvedUrl) ? resolvedUrl : undefined;

  if (!safeHref) {
    return (
      <div className={className} style={style} role="link" aria-disabled>
        {inner}
      </div>
    );
  }

  return (
    <a
      href={safeHref}
      target={isTel || isMailto ? undefined : "_blank"}
      rel={isTel || isMailto ? undefined : "noreferrer"}
      onClick={(e) => {
        click();
        if (email && safeHref && tryOpenGmailApp(email, safeHref)) {
          e.preventDefault();
        }
      }}
      className={className}
      style={style}
    >
      {inner}
    </a>
  );
}
