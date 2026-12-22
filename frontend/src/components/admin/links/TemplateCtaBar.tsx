import { useMemo } from "react";
import type { ProfileSection } from "@/lib/api";
import { labelForSectionType } from "@/lib/section-types";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Pencil } from "lucide-react";

const CTA_SECTION_TYPES = new Set([
  "cta_whatsapp",
  "cta_call",
  "cta_email",
  "cta_website",
  "cta_directions",
  "socials",
  "youtube",
  "linkedin",
]);

const CTA_PLATFORM: Record<string, string | undefined> = {
  cta_whatsapp: "whatsapp",
  cta_call: "phone",
  cta_directions: "maps",
};

const CTA_LINK_PRESET: Record<string, { url?: string; title?: string; phoneMode?: boolean } | undefined> = {
  cta_email: { url: "mailto:", title: "Email me" },
  cta_website: { url: "https://", title: "Website" },
  cta_directions: { url: "https://maps.google.com/?q=", title: "Directions" },
};

type Props = {
  sections: ProfileSection[];
  onEditCta: (config: {
    startView: "social" | "link";
    startSocialPlatform?: string;
    startLinkPreset?: { url?: string; title?: string; phoneMode?: boolean };
  }) => void;
};

export function TemplateCtaBar({ sections, onEditCta }: Props) {
  const ctas = useMemo(
    () => sections.filter((s) => s.visible && CTA_SECTION_TYPES.has(s.section_type)),
    [sections],
  );

  if (ctas.length === 0) return null;

  return (
    <Card className="mb-4 border-dashed p-4">
      <p className="text-sm font-medium">Template buttons</p>
      <p className="mt-0.5 text-xs text-muted-foreground">
        From your chosen template — tap to add or edit the linked info.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {ctas.map((section) => {
          const platform = CTA_PLATFORM[section.section_type];
          const linkPreset = CTA_LINK_PRESET[section.section_type];
          const label = section.title?.trim() || labelForSectionType(section.section_type);
          return (
            <Button
              key={section.id}
              type="button"
              variant="outline"
              size="sm"
              className="gap-1.5"
              onClick={() => {
                if (section.section_type === "socials") {
                  onEditCta({ startView: "social", startSocialPlatform: "instagram" });
                  return;
                }
                if (platform) {
                  onEditCta({ startView: "social", startSocialPlatform: platform });
                  return;
                }
                onEditCta({
                  startView: "link",
                  startLinkPreset: linkPreset ?? { url: "https://", title: label },
                });
              }}
            >
              <Pencil className="h-3.5 w-3.5" />
              {label}
            </Button>
          );
        })}
      </div>
    </Card>
  );
}
