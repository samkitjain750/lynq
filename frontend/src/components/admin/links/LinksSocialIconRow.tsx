import { Mail, Plus } from "lucide-react";
import { SocialIcon } from "@/components/SocialIcon";
import { getSocialPlatform } from "@/lib/social-platforms";
import type { SocialLink } from "@/lib/api";
import { cn } from "@/lib/utils";

export const LINKS_QUICK_PLATFORMS = ["instagram", "youtube", "whatsapp", "maps", "facebook", "x", "linkedin", "telegram"] as const;

type Props = {
  socials: SocialLink[];
  onAddSocial: (platformId: string) => void;
  onEditSocial: (social: SocialLink) => void;
  onAddEmailLink: () => void;
  onAddMore: () => void;
};

export function LinksSocialIconRow({
  socials,
  onAddSocial,
  onEditSocial,
  onAddEmailLink,
  onAddMore,
}: Props) {
  const active = socials.filter((s) => s.active);
  const configuredPlatforms = new Set(active.map((s) => s.platform));
  const quickAdd = LINKS_QUICK_PLATFORMS.filter((p) => !configuredPlatforms.has(p));

  return (
    <div className="mt-3 flex flex-wrap items-center gap-2.5">
      {active.map((social) => (
        <button
          key={social.id}
          type="button"
          onClick={() => onEditSocial(social)}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-muted transition hover:bg-muted/80"
          aria-label={`Edit ${getSocialPlatform(social.platform)?.name ?? social.platform}`}
          title={getSocialPlatform(social.platform)?.name ?? social.platform}
        >
          <SocialIcon platform={social.platform} className="h-5 w-5" />
        </button>
      ))}

      <button
        type="button"
        onClick={onAddEmailLink}
        className="relative flex h-10 w-10 items-center justify-center rounded-full border border-dashed border-muted-foreground/35 bg-muted/30 text-muted-foreground transition hover:border-brand/40 hover:bg-muted/60"
        aria-label="Add email link"
      >
        <Mail className="h-4 w-4" />
        <span className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-foreground text-background shadow-sm">
          <Plus className="h-2.5 w-2.5" strokeWidth={3} />
        </span>
      </button>

      {quickAdd.map((platformId) => (
        <button
          key={`add-${platformId}`}
          type="button"
          onClick={() => onAddSocial(platformId)}
          className="relative flex h-10 w-10 items-center justify-center rounded-full border border-dashed border-muted-foreground/35 bg-muted/30 transition hover:border-brand/40 hover:bg-muted/60"
          aria-label={`Add ${getSocialPlatform(platformId)?.name ?? platformId}`}
        >
          <SocialIcon platform={platformId} className="h-5 w-5 opacity-35" colored={false} />
          <span className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-foreground text-background shadow-sm">
            <Plus className="h-2.5 w-2.5" strokeWidth={3} />
          </span>
        </button>
      ))}

      <button
        type="button"
        onClick={onAddMore}
        className={cn(
          "flex h-10 min-w-10 items-center justify-center gap-1 rounded-full border border-dashed border-muted-foreground/35 px-3 text-xs text-muted-foreground transition hover:border-brand/40 hover:bg-muted/60",
        )}
      >
        <Plus className="h-3.5 w-3.5" />
        More
      </button>
    </div>
  );
}
