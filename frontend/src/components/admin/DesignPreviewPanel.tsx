import { Copy, ExternalLink } from "lucide-react";
import { ProfilePreview } from "@/components/ProfilePreview";
import { ProfileMobileLayout } from "@/components/ProfileMobileLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Link, ProfileSection, SocialLink, Theme, User } from "@/lib/api";

type Props = {
  username: string;
  profile: Pick<User, "username" | "display_name" | "bio" | "avatar_url" | "verified">;
  links: Link[];
  socials: SocialLink[];
  theme: Theme;
  contactCard?: { enabled: boolean } | null;
  crm?: { enabled: boolean } | null;
  sections?: ProfileSection[];
  showFooter?: boolean;
};

export function DesignPreviewPanel({
  username,
  profile,
  links,
  socials,
  theme,
  contactCard,
  crm,
  sections,
  showFooter,
}: Props) {
  const profileUrl = `${window.location.origin}/${username}`;

  async function copyUrl() {
    await navigator.clipboard.writeText(profileUrl);
  }

  async function shareProfile() {
    if (navigator.share) {
      try {
        await navigator.share({ title: profile.display_name ?? username, url: profileUrl });
        return;
      } catch {
        /* fall through */
      }
    }
    await copyUrl();
  }

  return (
    <div className="flex h-full flex-col">
      <div className="mb-4 flex items-center gap-2">
        <Input readOnly value={profileUrl.replace(/^https?:\/\//, "")} className="h-9 font-mono text-xs" />
        <Button variant="outline" size="icon" className="h-9 w-9 shrink-0" onClick={copyUrl} aria-label="Copy URL">
          <Copy className="h-4 w-4" />
        </Button>
        <Button variant="outline" size="icon" className="h-9 w-9 shrink-0" asChild>
          <a href={profileUrl} target="_blank" rel="noreferrer" aria-label="Open profile">
            <ExternalLink className="h-4 w-4" />
          </a>
        </Button>
      </div>

      <div className="mx-auto flex w-full max-w-[min(100%,400px)] flex-1 flex-col">
        <div className="flex h-[min(640px,calc(100vh-12rem))] w-full flex-col overflow-hidden rounded-[2.5rem] border-[10px] border-foreground/90 bg-foreground/90 p-2 shadow-2xl">
          <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-[1.75rem]">
            <ProfileMobileLayout
              theme={theme}
              onShare={shareProfile}
              framed
            >
              <ProfilePreview
                profile={profile}
                links={links}
                socials={socials}
                theme={theme}
                contactCard={contactCard}
                crm={crm}
                compact
                adminPreview
                embedded
                username={username}
                previewExternal
                sections={sections}
                showFooter={showFooter}
              />
            </ProfileMobileLayout>
          </div>
        </div>
      </div>
      <p className="mt-3 text-center text-xs text-muted-foreground">Live preview</p>
    </div>
  );
}
