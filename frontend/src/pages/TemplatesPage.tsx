import { useMemo, useRef, useState } from "react";
import { MarketingLayout } from "@/layouts/MarketingLayout";
import { IdentitySystemHero } from "@/components/templates/IdentitySystemHero";
import { IdentityCategoryNav } from "@/components/templates/IdentityCategoryNav";
import { FeaturedIdentityGrid } from "@/components/templates/FeaturedIdentityGrid";
import { IdentityShowcaseSection } from "@/components/templates/IdentityShowcaseSection";
import { IdentityCompareSection } from "@/components/templates/IdentityCompareSection";
import { PremiumStylesCarousel } from "@/components/templates/PremiumStylesCarousel";
import { NfcShowcaseSection } from "@/components/templates/NfcShowcaseSection";
import { IdentityPreviewModal } from "@/components/templates/IdentityPreviewModal";
import { IdentitySectionHeader } from "@/components/templates/IdentitySectionHeader";
import { FEATURED_CARD_IDS, templateById } from "@/lib/identity-page-data";
import { filterGalleryIdentities, type GalleryCategory } from "@/lib/identity-gallery";
import { IP, IP_SPACE } from "@/lib/identity-page-tokens";
import type { PageTemplate } from "@/lib/page-templates";

export default function TemplatesPage() {
  const [category, setCategory] = useState<GalleryCategory>("all");
  const [previewTemplate, setPreviewTemplate] = useState<PageTemplate | null>(null);
  const galleryRef = useRef<HTMLDivElement>(null);
  const premiumRef = useRef<HTMLElement>(null);

  const featuredIds = useMemo(() => {
    if (category === "premium-styles") return [];
    if (category === "all") return FEATURED_CARD_IDS;
    const filtered = new Set(filterGalleryIdentities(category).map((t) => t.id));
    return FEATURED_CARD_IDS.filter((id) => filtered.has(id));
  }, [category]);

  const moreIds = useMemo(() => {
    if (category === "premium-styles" || category === "all") return [];
    return filterGalleryIdentities(category)
      .map((t) => t.id)
      .filter((id) => !FEATURED_CARD_IDS.includes(id as (typeof FEATURED_CARD_IDS)[number]));
  }, [category]);

  function scrollToGallery() {
    galleryRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function scrollToPremium() {
    setCategory("premium-styles");
    premiumRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function handlePreview(id: string) {
    const t = templateById(id);
    if (t) setPreviewTemplate(t);
  }

  return (
    <MarketingLayout mainClassName="bg-[#F8FAFC]">
      <IdentitySystemHero onExplore={scrollToGallery} />

      <div ref={galleryRef} id="identity-gallery" className="scroll-mt-16">
        <IdentityCategoryNav
          active={category}
          onChange={setCategory}
          onPremium={scrollToPremium}
          sticky
        />

        {category !== "premium-styles" && (
          <section className={IP_SPACE.section}>
            <div className="mx-auto max-w-[1400px] px-6 sm:px-8">
              <IdentitySectionHeader
                eyebrow="FEATURED"
                title={category === "all" ? "Start with the best" : GALLERY_SECTION_TITLE[category] ?? "Identities"}
                description="Purpose-built profile systems with the right sections, CTAs, and layout for your profession."
              />

              {featuredIds.length > 0 ? (
                <div className="mt-16">
                  <FeaturedIdentityGrid ids={featuredIds} onPreview={handlePreview} />
                </div>
              ) : (
                <p className="mt-16 text-center text-base leading-relaxed" style={{ color: IP.muted }}>
                  No featured identities in this category.
                </p>
              )}

              {moreIds.length > 0 && (
                <div className="mt-24">
                  <IdentitySectionHeader
                    eyebrow="MORE"
                    title="More in this category"
                    align="center"
                  />
                  <div className="mt-16">
                    <FeaturedIdentityGrid ids={moreIds} onPreview={handlePreview} />
                  </div>
                </div>
              )}
            </div>
          </section>
        )}
      </div>

      {category === "all" && <IdentityShowcaseSection />}
      <IdentityCompareSection />
      <PremiumStylesCarousel ref={premiumRef} />
      <NfcShowcaseSection />

      <IdentityPreviewModal template={previewTemplate} onClose={() => setPreviewTemplate(null)} />
    </MarketingLayout>
  );
}

const GALLERY_SECTION_TITLE: Partial<Record<GalleryCategory, string>> = {
  creators: "Creator identities",
  professionals: "Professional identities",
  business: "Business identities",
  events: "Event identities",
  students: "Student identities",
};
