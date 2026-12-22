import { ProfilePreview } from "@/components/ProfilePreview";
import { mockProfileFromIdentityConfig } from "@/lib/identity-mock-profile";
import { cn } from "@/lib/utils";
import type { IdentityPreviewConfig } from "@/lib/identity-gallery";

export type DeviceSize = "hero" | "featured" | "featuredCard" | "showcase" | "carousel" | "modal" | "grid";

const SIZE: Record<DeviceSize, { frame: string; screen: string }> = {
  hero: {
    frame: "w-[min(88vw,320px)] sm:w-[340px] rounded-[2.5rem] p-[10px] shrink-0",
    screen: "h-[min(112vw,520px)] sm:h-[560px] rounded-[1.95rem]",
  },
  featured: {
    frame: "w-[300px] sm:w-[360px] lg:w-[400px] rounded-[2.5rem] p-[10px] shrink-0 sm:rounded-[2.75rem] sm:p-[11px]",
    screen: "h-[520px] rounded-[2rem] sm:h-[560px] sm:rounded-[2.1rem] lg:h-[600px]",
  },
  featuredCard: {
    frame: "w-[240px] sm:w-[260px] rounded-[2.35rem] p-[9px] shrink-0",
    screen: "h-[420px] rounded-[1.85rem] sm:h-[440px]",
  },
  showcase: {
    frame: "w-[300px] sm:w-[360px] md:w-[400px] lg:w-[420px] rounded-[2.5rem] p-[10px] shrink-0 sm:rounded-[3rem] sm:p-[12px]",
    screen: "h-[520px] rounded-[2rem] sm:h-[580px] sm:rounded-[2.25rem] md:h-[620px] lg:h-[660px]",
  },
  carousel: {
    frame: "mx-auto w-[230px] shrink-0 rounded-[2.25rem] p-[9px] sm:w-[250px]",
    screen: "h-[390px] rounded-[1.75rem] sm:h-[430px]",
  },
  modal: {
    frame: "w-[min(72vw,260px)] rounded-[2.5rem] p-[10px]",
    screen: "h-[min(105vw,440px)] rounded-[1.85rem] sm:h-[460px]",
  },
  grid: {
    frame: "mx-auto w-full max-w-[200px] rounded-[2.15rem] p-[8px] sm:max-w-[220px]",
    screen: "h-[360px] rounded-[1.65rem] sm:h-[380px]",
  },
};

type Props = {
  config: IdentityPreviewConfig;
  templateId?: string;
  size?: DeviceSize;
  className?: string;
  glow?: boolean;
};

export function PremiumDeviceMockup({
  config,
  templateId,
  size = "featured",
  className,
  glow = true,
}: Props) {
  const s = SIZE[size];
  const mock = mockProfileFromIdentityConfig(config, templateId);

  return (
    <div className={cn("relative mx-auto shrink-0", className)}>
      {glow && (
        <div
          className="pointer-events-none absolute inset-0 scale-105 rounded-full opacity-40 blur-[80px]"
          style={{ background: config.avatarGradient }}
          aria-hidden
        />
      )}
      <div
        className={cn(
          "relative mx-auto bg-[#0a0a0b] shadow-[0_20px_40px_-12px_rgba(15,23,42,0.4),0_0_0_1px_rgba(255,255,255,0.05)_inset]",
          s.frame,
        )}
      >
        <div className={cn("relative flex h-full overflow-hidden pointer-events-none select-none", s.screen)}>
          <ProfilePreview
            profile={mock.profile}
            links={mock.links}
            socials={mock.socials}
            theme={mock.theme}
            contactCard={mock.contactCard}
            compact
            deviceMockup
            showFooter
          />
        </div>
      </div>
    </div>
  );
}
