import { Link } from "react-router-dom";
import { useMemo, type ReactNode } from "react";
import { ProfileAvatar } from "@/components/ProfileAvatar";
import { SocialIcon } from "@/components/SocialIcon";
import { LinkPreviewButton } from "@/components/LinkPreviewButton";
import { publicContactVcardUrl, type Link as LinkType, type User } from "@/lib/api";
import { themeBackgroundStyle } from "@/lib/theme-background";
import { themeButtonStyle, buttonIconColor, type ThemeLike } from "@/lib/theme-styles";
import { fontCssFamily } from "@/lib/google-fonts";
import { GoogleFontLoader } from "@/components/GoogleFontLoader";
import { Contact } from "lucide-react";
import { getSocialPlatform } from "@/lib/social-platforms";
import { CrmLeadBlock } from "@/components/CrmLeadBlock";
import { ProfileSectionsRenderer } from "@/components/profile-sections/ProfileSectionsRenderer";
import type { ProfileSection } from "@/lib/section-types";
import { filterProfileSections, labelForSectionType } from "@/lib/section-types";
import { clampContactSaveIndex, getContactSaveAmongLinksIndex } from "@/lib/contact-save-position";
import { BRAND } from "@/lib/branding";
import { sanitizeProfileBio } from "@/lib/profile-bio";

type Social = { id: string; platform: string; url: string };

type PreviewLink = Pick<LinkType, "id" | "title" | "thumbnail" | "thumbnail_fit" | "maps_display" | "featured" | "url" | "slug">;

function ContactDownloadButton({
  username,
  theme,
  compact,
  deviceMockup,
  previewOnly,
}: {
  username: string;
  theme: ThemeLike;
  compact?: boolean;
  deviceMockup?: boolean;
  previewOnly?: boolean;
}) {
  const size = deviceMockup ? "h-7 w-7" : compact ? "h-8 w-8" : "h-10 w-10";
  const className = `relative flex w-full items-center ${
    deviceMockup ? "gap-2 px-3 py-2.5 text-xs cursor-default" : compact ? "gap-2 px-3 py-3 cursor-pointer" : "gap-3 px-4 py-4 cursor-pointer"
  } text-sm font-semibold transition ${previewOnly || deviceMockup ? "" : "hover:scale-[1.02]"}`;
  const style = themeButtonStyle(theme);
  const iconColor = buttonIconColor(theme);

  const inner = (
    <>
      <div
        className={`${size} flex shrink-0 items-center justify-center overflow-hidden rounded-md bg-white/20`}
        style={{ color: iconColor }}
      >
        <Contact className={compact ? "h-4 w-4" : "h-5 w-5"} aria-hidden />
      </div>
      <span className="min-w-0 flex-1 px-1 text-center">
        <span className="block break-words leading-snug [overflow-wrap:anywhere] line-clamp-2">Save contact</span>
      </span>
      <div className={`${size} shrink-0`} aria-hidden />
    </>
  );

  if (previewOnly || deviceMockup) {
    return (
      <div className={className} style={style} aria-hidden>
        {inner}
      </div>
    );
  }

  return (
    <a
      href={publicContactVcardUrl(username)}
      className={className}
      style={style}
    >
      {inner}
    </a>
  );
}

export function ProfilePreview({
  profile,
  links = [],
  socials = [],
  theme,
  crm,
  contactCard,
  compact = false,
  showFooter = false,
  username,
  previewExternal = false,
  onLinkClick,
  adminPreview = false,
  sections,
  deviceMockup = false,
  embedded = false,
}: {
  profile: Pick<User, "username" | "display_name" | "bio" | "avatar_url" | "verified">;
  links?: PreviewLink[];
  socials?: Social[];
  theme: ThemeLike;
  crm?: { enabled: boolean } | null;
  contactCard?: { enabled: boolean } | null;
  compact?: boolean;
  showFooter?: boolean;
  username?: string;
  /** Open profile/link clicks in a new tab (for admin live preview). */
  previewExternal?: boolean;
  onLinkClick?: (linkId: string) => void;
  /** Linktree-style admin phone preview layout. */
  adminPreview?: boolean;
  /** When set, renders section-based layout instead of the legacy stack. */
  sections?: ProfileSection[];
  /** Tighter layout inside marketing device frames. */
  deviceMockup?: boolean;
  /** Inside ProfileMobileLayout — no page background, compact mobile padding. */
  embedded?: boolean;
}) {
  const themeShowFooter = (theme as { show_footer?: boolean }).show_footer !== false;
  const effectiveShowFooter = showFooter ?? themeShowFooter;

  const resolvedSections = useMemo(() => {
    const base = sections?.length ? filterProfileSections(sections) : sections;
    if (!base?.length) return base;
    const types = new Set(base.map((s) => s.section_type));
    const extras: ProfileSection[] = [];
    if (contactCard?.enabled && !types.has("contact_save")) {
      extras.push({
        id: "__preview-contact-save",
        section_type: "contact_save",
        position: base.length,
        visible: true,
        title: labelForSectionType("contact_save"),
        config: null,
      });
    }
    if (effectiveShowFooter && !types.has("footer")) {
      extras.push({
        id: "__preview-footer",
        section_type: "footer",
        position: base.length + extras.length,
        visible: true,
        title: labelForSectionType("footer"),
        config: null,
      });
    }
    return extras.length ? [...base, ...extras] : base;
  }, [sections, contactCard?.enabled, effectiveShowFooter]);

  const useSections = Boolean(resolvedSections && resolvedSections.length > 0);
  const isEmbeddedPublic = embedded && !adminPreview && !deviceMockup;
  const useCompact = compact || adminPreview || isEmbeddedPublic;
  const avatarSize = deviceMockup
    ? "h-14 w-14"
    : adminPreview
      ? "h-[72px] w-[72px]"
      : compact
        ? "h-20 w-20"
        : "h-24 w-24";
  const topPad = deviceMockup
    ? "flex min-h-full h-full flex-col px-4 pb-6 pt-3"
    : embedded
      ? "pt-[4.75rem] pb-4 px-4"
      : adminPreview
      ? "pt-16 pb-4 px-4"
      : compact
        ? "min-h-full p-6"
        : "min-h-screen px-5 py-12";
  const shellStyle = embedded || adminPreview
    ? { color: theme.text_color, fontFamily: fontCssFamily(theme.font_family) }
    : { ...themeBackgroundStyle(theme), color: theme.text_color, fontFamily: fontCssFamily(theme.font_family) };

  return (
    <>
      <GoogleFontLoader family={theme.font_family} />
      <div
        className={`w-full ${deviceMockup ? topPad : embedded ? topPad : adminPreview ? topPad : compact ? "min-h-full p-6" : "min-h-screen px-5 py-12"}`}
        style={shellStyle}
      >
      <div className={deviceMockup || embedded || adminPreview || (compact && !adminPreview) ? "" : "mx-auto max-w-md"}>
        {useSections ? (
          <ProfileSectionsRenderer
            sections={resolvedSections!}
            profile={profile}
            links={links}
            socials={socials}
            theme={theme}
            crm={crm}
            contactCard={contactCard}
            compact={useCompact}
            adminPreview={adminPreview}
            username={username}
            previewExternal={previewExternal}
            onLinkClick={onLinkClick}
            showFooter={effectiveShowFooter}
          />
        ) : (
        <>
        <div className="text-center">
          {username && previewExternal ? (
            <a
              href={`/${profile.username}`}
              target="_blank"
              rel="noreferrer"
              className="inline-block transition hover:opacity-90"
            >
              <ProfileAvatar
                profile={profile}
                className={`mx-auto ${avatarSize} ${theme.avatar_shape === "circle" ? "rounded-full" : compact ? "rounded-lg" : "rounded-2xl"}`}
              />
            </a>
          ) : (
            <ProfileAvatar
              profile={profile}
              className={`mx-auto ${avatarSize} ${theme.avatar_shape === "circle" ? "rounded-full" : compact ? "rounded-lg" : "rounded-2xl"}`}
            />
          )}
          <div className={`flex items-center justify-center gap-1 font-bold ${deviceMockup ? "mt-2 text-sm" : adminPreview ? "mt-4 text-sm" : compact ? "mt-3 text-base" : "mt-4 text-xl"}`}>
            {username && previewExternal ? (
              <a href={`/${profile.username}`} target="_blank" rel="noreferrer" className="hover:underline">
                {profile.display_name || `@${profile.username}`}
              </a>
            ) : (
              profile.display_name || `@${profile.username}`
            )}
          </div>
          {profile.display_name && (
          <div className={`opacity-70 ${compact ? "mt-0.5 text-xs" : "mt-0.5 text-sm"}`}>
            {username && previewExternal ? (
              <a href={`/${profile.username}`} target="_blank" rel="noreferrer" className="hover:underline">
                @{profile.username}
              </a>
            ) : (
              `@${profile.username}`
            )}
          </div>
          )}
          {(() => {
            const bio = sanitizeProfileBio(profile.bio, profile.display_name);
            return bio ? (
              <p className={`mx-auto max-w-xs opacity-80 ${deviceMockup ? "mt-1 text-[10px] leading-snug" : compact ? "mt-2 text-xs" : "mt-3 text-sm"}`}>{bio}</p>
            ) : null;
          })()}
          {socials.length > 0 && (
            <div className={`flex justify-center gap-1.5 ${deviceMockup ? "mt-2" : compact ? "mt-4" : "mt-5"}`}>
              {socials.map((s) => {
                const iconClass = deviceMockup ? "h-3.5 w-3.5" : compact ? "h-4 w-4" : "h-5 w-5";
                const wrapClass = `rounded-full bg-white/90 shadow-sm ${deviceMockup ? "p-1" : "p-1.5"} ${username && !deviceMockup ? "cursor-pointer transition hover:scale-110" : ""}`;
                const icon = <SocialIcon platform={s.platform} className={iconClass} />;
                if (deviceMockup || !username) {
                  return (
                    <span key={s.id} className={wrapClass} title={getSocialPlatform(s.platform)?.name ?? s.platform} aria-hidden>
                      {icon}
                    </span>
                  );
                }
                return (
                  <a
                    key={s.id}
                    href={s.url}
                    target={s.url.trim().toLowerCase().startsWith("tel:") ? undefined : "_blank"}
                    rel={s.url.trim().toLowerCase().startsWith("tel:") ? undefined : "noreferrer"}
                    aria-label={getSocialPlatform(s.platform)?.name ?? s.platform}
                    className={wrapClass}
                  >
                    {icon}
                  </a>
                );
              })}
            </div>
          )}
        </div>
        <div className={deviceMockup ? "mt-3 space-y-1.5" : adminPreview ? "mt-6 space-y-2 px-0" : compact ? "mt-5 space-y-2" : "mt-8 space-y-3"}>
          {(() => {
            const ordered = links;
            const showSave = Boolean(contactCard?.enabled && (username || deviceMockup));
            const saveBtn = showSave ? (
              <ContactDownloadButton
                key="__contact_save__"
                username={username ?? profile.username}
                theme={theme}
                compact={compact}
                deviceMockup={deviceMockup}
                previewOnly={adminPreview || deviceMockup}
              />
            ) : null;
            const among = clampContactSaveIndex(getContactSaveAmongLinksIndex(sections), ordered.length);
            const nodes: ReactNode[] = ordered.map((l) => (
              <LinkPreviewButton
                key={l.id}
                link={l}
                theme={theme}
                featured={l.featured}
                compact={compact}
                deviceMockup={deviceMockup}
                username={username}
                onLinkClick={onLinkClick}
              />
            ));
            if (saveBtn) nodes.splice(among, 0, saveBtn);
            return nodes;
          })()}
          {links.length === 0 && !contactCard?.enabled && !adminPreview && (
            <p className={`text-center opacity-60 ${compact ? "py-6 text-xs" : "py-10 text-sm"}`}>No links yet.</p>
          )}
          {crm?.enabled && username && !adminPreview && (
            <CrmLeadBlock username={profile.username} theme={theme} />
          )}
        </div>
        {showFooter && (
          <div className={`text-center opacity-50 ${deviceMockup ? "mt-3 pb-0.5 text-[9px]" : compact ? "mt-6 text-[10px]" : "mt-12 text-xs"}`}>
            {username && !deviceMockup ? (
              <Link to="/" className="hover:underline">Made with {BRAND.name}</Link>
            ) : (
              `Made with ${BRAND.name}`
            )}
          </div>
        )}
        </>
        )}
      </div>
    </div>
    </>
  );
}
