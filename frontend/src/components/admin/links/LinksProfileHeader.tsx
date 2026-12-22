import { Link } from "react-router-dom";
import { ProfileAvatar } from "@/components/ProfileAvatar";
import { LinksSocialIconRow } from "@/components/admin/links/LinksSocialIconRow";
import type { SocialLink, User } from "@/lib/api";
import { sanitizeProfileBio } from "@/lib/profile-bio";

type Props = {
  profile: Pick<User, "username" | "display_name" | "bio" | "avatar_url" | "verified">;
  socials: SocialLink[];
  onAddSocial: (platformId: string) => void;
  onEditSocial: (social: SocialLink) => void;
  onAddEmailLink: () => void;
  onAddMore: () => void;
};

export function LinksProfileHeader({
  profile,
  socials,
  onAddSocial,
  onEditSocial,
  onAddEmailLink,
  onAddMore,
}: Props) {
  return (
    <div className="mb-6 flex items-start gap-4" data-tour="profile-header">
      <ProfileAvatar profile={profile} className="h-16 w-16 shrink-0 rounded-full" />
      <div className="min-w-0 flex-1 pt-0.5">
        <div className="flex items-center gap-1 font-semibold">
          @{profile.username}
        </div>
        {(() => {
          const bio = sanitizeProfileBio(profile.bio, profile.display_name);
          return bio ? (
            <p className="mt-1 text-sm text-muted-foreground">{bio}</p>
          ) : (
            <Link to="/admin/profile" className="mt-1 inline-block text-sm text-brand hover:underline">
              + Add bio
            </Link>
          );
        })()}
        <LinksSocialIconRow
          socials={socials}
          onAddSocial={onAddSocial}
          onEditSocial={onEditSocial}
          onAddEmailLink={onAddEmailLink}
          onAddMore={onAddMore}
        />
      </div>
    </div>
  );
}
