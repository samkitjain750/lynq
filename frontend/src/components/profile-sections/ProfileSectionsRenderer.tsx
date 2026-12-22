import { Link } from "react-router-dom";
import {
  Calendar,
  Contact,
  Globe,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Sparkles,
  Star,
} from "lucide-react";
import { ProfileAvatar } from "@/components/ProfileAvatar";
import { SocialIcon } from "@/components/SocialIcon";
import { CrmLeadBlock } from "@/components/CrmLeadBlock";
import { BRAND } from "@/lib/branding";
import { publicContactVcardUrl, type Link as LinkType, type User } from "@/lib/api";
import type { ProfileSection } from "@/lib/section-types";
import { labelForSectionType } from "@/lib/section-types";
import { getSocialPlatform } from "@/lib/social-platforms";
import { themeButtonStyle, buttonIconColor, type ThemeLike } from "@/lib/theme-styles";
import { LinkPreviewButton } from "@/components/LinkPreviewButton";
import { MapsLinkCard } from "@/components/MapsLinkCard";
import { isGoogleMapsUrl, shouldShowMapsEmbed } from "@/lib/maps-link";
import { clampContactSaveIndex, getContactSaveAmongLinksIndex } from "@/lib/contact-save-position";
import { sanitizeProfileBio } from "@/lib/profile-bio";
import type { ReactNode } from "react";

type Social = { id: string; platform: string; url: string };
type PreviewLink = Pick<LinkType, "id" | "title" | "thumbnail" | "thumbnail_fit" | "maps_display" | "featured" | "url" | "slug">;

export type ProfileSectionsContext = {
  profile: Pick<User, "username" | "display_name" | "bio" | "avatar_url" | "verified">;
  links: PreviewLink[];
  socials?: Social[];
  theme: ThemeLike;
  crm?: { enabled: boolean } | null;
  contactCard?: { enabled: boolean } | null;
  compact?: boolean;
  adminPreview?: boolean;
  username?: string;
  previewExternal?: boolean;
  onLinkClick?: (linkId: string) => void;
  showFooter?: boolean;
  /** Full section list (used for Save contact position among links). */
  allSections?: ProfileSection[];
};

function btnClass(compact?: boolean, adminPreview?: boolean) {
  return `relative flex w-full cursor-pointer items-center ${compact ? "gap-2 px-3 py-3" : "gap-3 px-4 py-4"} text-sm font-semibold transition ${adminPreview ? "" : "hover:scale-[1.02]"}`;
}

function SectionCta({
  label,
  href,
  icon: Icon,
  theme,
  compact,
  adminPreview,
}: {
  label: string;
  href?: string;
  icon: typeof Phone;
  theme: ThemeLike;
  compact?: boolean;
  adminPreview?: boolean;
}) {
  const size = compact ? "h-8 w-8" : "h-10 w-10";
  const style = themeButtonStyle(theme);
  const iconColor = buttonIconColor(theme);
  const inner = (
    <>
      <div
        className={`${size} flex shrink-0 items-center justify-center rounded-md bg-white/20`}
        style={{ color: iconColor }}
      >
        <Icon className={compact ? "h-4 w-4" : "h-5 w-5"} />
      </div>
      <span className="min-w-0 flex-1 px-1 text-center">
        <span className="block break-words leading-snug [overflow-wrap:anywhere] line-clamp-2">{label}</span>
      </span>
      <div className={`${size} shrink-0`} aria-hidden />
    </>
  );
  if (!href || adminPreview) {
    return (
      <div className={btnClass(compact, adminPreview)} style={style}>
        {inner}
      </div>
    );
  }
  const isTel = href.startsWith("tel:");
  const isVcard = /contact\.vcf|\.vcf(?:$|\?)/i.test(href);
  return (
    <a
      href={href}
      // vCard / tel must stay in the same window so iOS Safari can open Contacts
      target={isTel || isVcard ? undefined : "_blank"}
      rel={isTel || isVcard ? undefined : "noreferrer"}
      className={btnClass(compact, adminPreview)}
      style={style}
    >
      {inner}
    </a>
  );
}

function SectionCard({
  title,
  children,
  theme,
  compact,
}: {
  title: string;
  children: React.ReactNode;
  theme: ThemeLike;
  compact?: boolean;
}) {
  return (
    <div
      className={`rounded-xl border border-white/10 bg-white/10 backdrop-blur-sm ${compact ? "p-3" : "p-4"}`}
      style={{ color: theme.text_color }}
    >
      <p className={`font-semibold ${compact ? "text-xs" : "text-sm"}`}>{title}</p>
      <div className={`opacity-90 ${compact ? "mt-2 text-xs" : "mt-3 text-sm"}`}>{children}</div>
    </div>
  );
}

function findSocial(socials: Social[], platform: string) {
  return socials.find((s) => s.platform === platform)?.url;
}

function findLinkByKeyword(links: PreviewLink[], ...keywords: string[]) {
  const lower = keywords.map((k) => k.toLowerCase());
  return links.find((l) => lower.some((k) => l.title.toLowerCase().includes(k) || l.url.toLowerCase().includes(k)));
}

function isGenericContactLink(link: PreviewLink) {
  const title = link.title.toLowerCase();
  const url = link.url.toLowerCase();
  return title === "call" || title === "email" || url.startsWith("tel:") || url.startsWith("mailto:");
}

function isMapsLink(link: PreviewLink) {
  const url = link.url.toLowerCase();
  return url.includes("google.com/maps") || url.includes("maps.app.goo.gl") || link.title.toLowerCase().includes("direction");
}

function isWebsiteLink(link: PreviewLink) {
  const url = link.url.toLowerCase();
  return (
    (url.startsWith("http") || url.startsWith("www.")) &&
    !url.startsWith("tel:") &&
    !url.startsWith("mailto:") &&
    !url.includes("wa.me") &&
    !isMapsLink(link)
  );
}

function iconSocials(socials: Social[]) {
  return socials.filter((s) => s.platform !== "phone" && s.platform !== "whatsapp");
}

function visibleSectionTypes(sections?: ProfileSection[]) {
  return new Set((sections ?? []).filter((s) => s.visible).map((s) => s.section_type));
}

function linksForLinksSection(links: PreviewLink[], sections?: ProfileSection[]) {
  const visible = visibleSectionTypes(sections);
  return links.filter((link) => {
    if (visible.has("cta_call") && (link.title.toLowerCase() === "call" || link.url.startsWith("tel:"))) return false;
    if (visible.has("cta_email") && (link.title.toLowerCase() === "email" || link.url.startsWith("mailto:"))) return false;
    if (visible.has("cta_whatsapp") && (link.title.toLowerCase().includes("whatsapp") || link.url.includes("wa.me"))) {
      return false;
    }
    if (visible.has("cta_website") && isWebsiteLink(link)) return false;
    if (visible.has("cta_directions") && isMapsLink(link)) return false;
    return true;
  });
}

function sectionHasMatchingContent(sectionType: string, links: PreviewLink[], socials: Social[]) {
  const keywords = sectionType.replace(/_/g, " ");
  if (findLinkByKeyword(links, keywords, sectionType)) return true;
  if (sectionType === "linkedin" && findSocial(socials, "linkedin")) return true;
  if (sectionType === "github" && findLinkByKeyword(links, "github")) return true;
  if (sectionType === "youtube" && (findSocial(socials, "youtube") || findLinkByKeyword(links, "youtube"))) return true;
  return links.some((l) => !isGenericContactLink(l) && !isWebsiteLink(l) && !isMapsLink(l));
}

function ctaDisplayLabel(section: ProfileSection, matchedLink?: PreviewLink | null): string {
  if (section.title?.trim()) return section.title.trim();
  if (matchedLink?.title?.trim()) return matchedLink.title.trim();
  return labelForSectionType(section.section_type);
}

function renderCta(
  section: ProfileSection,
  ctx: ProfileSectionsContext,
  {
    href,
    matchedLink,
    icon,
  }: {
    href?: string;
    matchedLink?: PreviewLink | null;
    icon: typeof Phone;
  },
) {
  const { theme, compact, adminPreview } = ctx;
  if (!href && !adminPreview) return null;
  return (
    <SectionCta
      key={section.id}
      label={ctaDisplayLabel(section, matchedLink)}
      href={href}
      icon={icon}
      theme={theme}
      compact={compact}
      adminPreview={adminPreview}
    />
  );
}

function LinksBlock({
  links,
  theme,
  compact,
  username,
  adminPreview,
  onLinkClick,
  featuredOnly,
  contactSave,
  amongLinksIndex,
}: {
  links: PreviewLink[];
  theme: ThemeLike;
  compact?: boolean;
  username?: string;
  adminPreview?: boolean;
  onLinkClick?: (id: string) => void;
  featuredOnly?: boolean;
  contactSave?: ReactNode;
  amongLinksIndex?: number | null;
}) {
  const ordered = featuredOnly ? links.filter((l) => l.featured) : links;

  if (ordered.length === 0 && !contactSave) return null;

  const nodes: ReactNode[] = ordered.map((l) => (
    <LinkPreviewButton
      key={l.id}
      link={l}
      theme={theme}
      featured={l.featured}
      compact={compact}
      username={username}
      adminPreview={adminPreview}
      onLinkClick={onLinkClick}
    />
  ));

  if (contactSave) {
    const idx = clampContactSaveIndex(amongLinksIndex, ordered.length);
    nodes.splice(idx, 0, <div key="__contact_save__">{contactSave}</div>);
  }

  return <div className="space-y-2">{nodes}</div>;
}

function renderSection(section: ProfileSection, ctx: ProfileSectionsContext) {
  const {
    profile,
    links,
    socials = [],
    theme,
    crm,
    contactCard,
    compact,
    adminPreview,
    username,
    onLinkClick,
    showFooter,
  } = ctx;
  const title = section.title ?? labelForSectionType(section.section_type);
  const avatarSize = adminPreview ? "h-[72px] w-[72px]" : compact ? "h-20 w-20" : "h-24 w-24";

  switch (section.section_type) {
    case "header":
      return (
        <div key={section.id} className="text-center">
          <ProfileAvatar
            profile={profile}
            className={`mx-auto ${avatarSize} ${theme.avatar_shape === "circle" ? "rounded-full" : compact ? "rounded-lg" : "rounded-2xl"}`}
          />
          <div className={`flex items-center justify-center gap-1 font-bold ${adminPreview ? "mt-4 text-sm" : compact ? "mt-3 text-base" : "mt-4 text-xl"}`}>
            {profile.display_name || `@${profile.username}`}
          </div>
          {profile.display_name && (
            <div className={`opacity-70 ${compact ? "mt-0.5 text-xs" : "mt-0.5 text-sm"}`}>@{profile.username}</div>
          )}
          {(() => {
            const bio = sanitizeProfileBio(profile.bio, profile.display_name);
            return bio ? (
              <p className={`mx-auto max-w-xs opacity-80 ${compact ? "mt-2 text-xs" : "mt-3 text-sm"}`}>{bio}</p>
            ) : null;
          })()}
        </div>
      );

    case "socials": {
      const icons = iconSocials(socials);
      if (icons.length === 0) return null;
      return (
        <div key={section.id} className={`flex justify-center gap-2 ${compact ? "mt-2" : "mt-4"}`}>
          {icons.map((s) => (
            <a
              key={s.id}
              href={adminPreview ? undefined : s.url}
              target="_blank"
              rel="noreferrer"
              aria-label={getSocialPlatform(s.platform)?.name ?? s.platform}
              className="rounded-full bg-white/90 p-1.5 shadow-sm transition hover:scale-110"
            >
              <SocialIcon platform={s.platform} className={compact ? "h-4 w-4" : "h-5 w-5"} />
            </a>
          ))}
        </div>
      );
    }

    case "links": {
      const injectSave = Boolean(contactCard?.enabled && username);
      const among = getContactSaveAmongLinksIndex(ctx.allSections);
      const displayLinks = linksForLinksSection(links, ctx.allSections);
      if (displayLinks.length === 0 && !injectSave && !adminPreview) return null;
      return (
        <div key={section.id}>
          <LinksBlock
            links={displayLinks}
            theme={theme}
            compact={compact}
            username={username}
            adminPreview={adminPreview}
            onLinkClick={onLinkClick}
            amongLinksIndex={among}
            contactSave={
              injectSave ? (
                <SectionCta
                  label="Save contact"
                  href={adminPreview ? undefined : publicContactVcardUrl(username!)}
                  icon={Contact}
                  theme={theme}
                  compact={compact}
                  adminPreview={adminPreview}
                />
              ) : undefined
            }
          />
        </div>
      );
    }

    case "contact_save": {
      // When Links section is visible, Save contact is injected among links instead.
      const linksVisible = ctx.allSections?.some((s) => s.section_type === "links" && s.visible);
      if (linksVisible && contactCard?.enabled) return null;
      if (!contactCard?.enabled || !username) return null;
      return (
        <SectionCta
          key={section.id}
          label="Save contact"
          href={adminPreview ? undefined : publicContactVcardUrl(username)}
          icon={Contact}
          theme={theme}
          compact={compact}
          adminPreview={adminPreview}
        />
      );
    }

    case "cta_whatsapp": {
      const matched = findLinkByKeyword(links, "whatsapp", "wa.me");
      return renderCta(section, ctx, {
        href: findSocial(socials, "whatsapp") ?? matched?.url,
        matchedLink: matched,
        icon: MessageCircle,
      });
    }

    case "cta_call": {
      const matched = findLinkByKeyword(links, "call", "tel");
      return renderCta(section, ctx, {
        href: matched?.url ?? findSocial(socials, "phone"),
        matchedLink: matched,
        icon: Phone,
      });
    }

    case "cta_email": {
      const matched = findLinkByKeyword(links, "email", "mailto");
      return renderCta(section, ctx, {
        href: matched?.url,
        matchedLink: matched,
        icon: Mail,
      });
    }

    case "cta_website": {
      const matched =
        findLinkByKeyword(links, "website") ??
        links.find((l) => isWebsiteLink(l));
      return renderCta(section, ctx, {
        href: matched?.url,
        matchedLink: matched,
        icon: Globe,
      });
    }

    case "cta_directions": {
      const matched = findLinkByKeyword(links, "map", "direction", "location", "google.com/maps");
      const href = findSocial(socials, "maps") ?? matched?.url;
      if (href && isGoogleMapsUrl(href) && !adminPreview && (!matched || shouldShowMapsEmbed(matched))) {
        return (
          <MapsLinkCard
            key={section.id}
            title={ctaDisplayLabel(section, matched)}
            url={href}
            theme={theme}
            compact={compact}
          />
        );
      }
      return renderCta(section, ctx, {
        href,
        matchedLink: matched,
        icon: MapPin,
      });
    }

    case "crm":
      if (!crm?.enabled || !username || adminPreview) return null;
      return <CrmLeadBlock key={section.id} username={profile.username} theme={theme} />;

    case "footer":
      if (!showFooter) return null;
      return (
        <div key={section.id} className={`text-center opacity-50 ${compact ? "mt-6 text-[10px]" : "mt-12 text-xs"}`}>
          {username ? (
            <Link to="/" className="hover:underline">
              Made with {BRAND.name}
            </Link>
          ) : (
            `Made with ${BRAND.name}`
          )}
        </div>
      );

    case "featured_video":
    case "content_latest":
      return (
        <div key={section.id} className="space-y-2">
          <p className={`text-center font-medium opacity-80 ${compact ? "text-xs" : "text-sm"}`}>{title}</p>
          <LinksBlock
            links={links.filter((l) => l.featured).length ? links.filter((l) => l.featured) : links.slice(0, 1)}
            theme={theme}
            compact={compact}
            username={username}
            adminPreview={adminPreview}
            onLinkClick={onLinkClick}
            featuredOnly
          />
        </div>
      );

    case "couple_story":
    case "about":
      return (
        <SectionCard key={section.id} title={title} theme={theme} compact={compact}>
          {sanitizeProfileBio(profile.bio, profile.display_name) || "Tell your story in Profile settings."}
        </SectionCard>
      );

    case "gallery":
    case "portfolio":
    case "products": {
      const sectionLinks = links.filter((l) => !isGenericContactLink(l) && !isWebsiteLink(l) && !isMapsLink(l));
      if (sectionLinks.length === 0 && !adminPreview) return null;
      return (
        <div key={section.id}>
          <p className={`mb-2 text-center font-medium ${compact ? "text-xs" : "text-sm"}`}>{title}</p>
          <div className="grid grid-cols-2 gap-2">
            {sectionLinks.slice(0, 4).map((l) => (
              <LinkPreviewButton key={l.id} link={l} theme={theme} compact adminPreview={adminPreview} onLinkClick={onLinkClick} />
            ))}
          </div>
        </div>
      );
    }

    case "rsvp":
    case "book_call":
    case "registration":
    case "buy_now":
    case "inquiry":
    case "demo": {
      const matched = findLinkByKeyword(links, section.section_type.replace("cta_", ""), title.split(" ")[0] ?? "");
      return renderCta(section, ctx, {
        href: matched?.url,
        matchedLink: matched,
        icon: Calendar,
      });
    }

    case "venue":
    case "location":
      return (
        <SectionCard key={section.id} title={title} theme={theme} compact={compact}>
          {findLinkByKeyword(links, "venue", "map", "location")?.title ?? "Add a maps or venue link."}
        </SectionCard>
      );

    case "testimonials":
    case "services":
    case "pricing":
    case "team":
    case "reviews":
    case "menu":
    case "schedule":
    case "speakers":
    case "sessions":
    case "referral":
    case "events":
    case "projects":
    case "resume":
    case "articles":
    case "youtube":
    case "podcast":
    case "github":
    case "linkedin":
    case "join_community":
    case "brand_collab":
    case "family_details":
    case "categories":
    case "case_studies":
      if (!adminPreview && !sectionHasMatchingContent(section.section_type, links, socials)) return null;
      return (
        <div key={section.id} className="space-y-2">
          <SectionCard title={title} theme={theme} compact={compact}>
            {findLinkByKeyword(links, section.section_type.replace(/_/g, " "))?.title ??
              `Add links for ${title.toLowerCase()} in your Links page.`}
          </SectionCard>
          {(() => {
            const sectionLinks = links.filter((l) => !isGenericContactLink(l));
            if (sectionLinks.length === 0) return null;
            return (
              <LinksBlock
                links={sectionLinks.slice(0, 2)}
                theme={theme}
                compact={compact}
                username={username}
                adminPreview={adminPreview}
                onLinkClick={onLinkClick}
              />
            );
          })()}
        </div>
      );

    default:
      return (
        <SectionCard key={section.id} title={title} theme={theme} compact={compact}>
          <Sparkles className="mb-1 inline h-3.5 w-3.5 opacity-60" /> {title}
        </SectionCard>
      );
  }
}

export function ProfileSectionsRenderer({
  sections,
  ...ctx
}: ProfileSectionsContext & { sections: ProfileSection[] }) {
  const visible = sections.filter((s) => s.visible);
  const fullCtx: ProfileSectionsContext = { ...ctx, allSections: sections };

  return (
    <div className={ctx.compact && !ctx.adminPreview ? "space-y-3" : "space-y-4"}>
      {visible.map((section) => renderSection(section, fullCtx))}
      {visible.length === 0 && (
        <p className={`text-center opacity-60 ${ctx.compact ? "py-6 text-xs" : "py-10 text-sm"}`}>
          No sections visible.
        </p>
      )}
    </div>
  );
}
