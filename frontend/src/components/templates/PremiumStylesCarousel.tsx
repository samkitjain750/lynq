import { forwardRef, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { Sparkles } from "lucide-react";
import useEmblaCarousel from "embla-carousel-react";
import { WheelGesturesPlugin } from "embla-carousel-wheel-gestures";
import { PremiumDeviceMockup } from "@/components/templates/PremiumDeviceMockup";
import { IdentitySectionHeader } from "@/components/templates/IdentitySectionHeader";
import { premiumStylePreview, PREMIUM_STYLE_TEMPLATES, type IdentityPreviewConfig } from "@/lib/identity-gallery";
import { registerUrlForTemplate } from "@/lib/page-templates";
import type { PageTemplate } from "@/lib/page-templates";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { IP, IP_TYPE } from "@/lib/identity-page-tokens";

type StyleCardData = {
  style: PageTemplate;
  config: IdentityPreviewConfig;
  styleNote: string;
  shortName: string;
};

function StyleCard({ data }: { data: StyleCardData }) {
  return (
    <article className="h-full overflow-hidden rounded-[20px] border border-slate-200 bg-[#F8FAFC] shadow-sm sm:rounded-[24px]">
      <div className="flex items-center justify-center overflow-hidden bg-gradient-to-b from-slate-100 to-white px-4 py-6 sm:px-5 sm:py-7">
        <PremiumDeviceMockup config={data.config} templateId={data.style.id} size="carousel" glow={false} />
      </div>
      <div className="p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4" style={{ color: IP.link }} />
          <span className={IP_TYPE.eyebrow} style={{ color: IP.link }}>
            Pro
          </span>
        </div>
        <h3 className={cn("mt-2", IP_TYPE.card)} style={{ color: IP.heading }}>
          {data.shortName}
        </h3>
        <p className={cn("mt-1.5 line-clamp-2", IP_TYPE.body)} style={{ color: IP.body }}>
          {data.styleNote}
        </p>
        <Button
          asChild
          variant="outline"
          className="mt-4 h-10 w-full rounded-full border-slate-300 text-sm font-medium sm:mt-5 sm:h-11 sm:text-[15px]"
          style={{ color: IP.heading }}
        >
          <Link to={registerUrlForTemplate(data.style.id)}>Use style</Link>
        </Button>
      </div>
    </article>
  );
}

export const PremiumStylesCarousel = forwardRef<HTMLElement>(function PremiumStylesCarousel(_, ref) {
  const [emblaRef, emblaApi] = useEmblaCarousel(
    {
      loop: true,
      align: "start",
      containScroll: false,
      dragFree: false,
      duration: 40,
      skipSnaps: false,
      slidesToScroll: 1,
    },
    [WheelGesturesPlugin()],
  );

  const items = useMemo(() => {
    const rows: StyleCardData[] = [];
    for (const style of PREMIUM_STYLE_TEMPLATES) {
      const preview = premiumStylePreview(style.id);
      if (!preview) continue;
      const { styleNote, ...config } = preview;
      rows.push({
        style,
        config,
        styleNote,
        shortName: style.name.replace(" Style", ""),
      });
    }
    return rows;
  }, []);

  useEffect(() => {
    if (!emblaApi) return;
    const onResize = () => emblaApi.reInit();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [emblaApi]);

  return (
    <section ref={ref} className="border-t border-slate-200 bg-white py-12 sm:py-16 lg:py-20">
      <div className="mx-auto max-w-[1400px] px-4 sm:px-8">
        <IdentitySectionHeader
          eyebrow="VISUAL SKINS"
          title="Premium styles"
          description="Apply any visual skin on top of your identity — not a replacement for it."
          align="left"
          className="max-w-xl"
        />

        <div
          ref={emblaRef}
          className="mt-8 cursor-grab overflow-hidden touch-pan-x active:cursor-grabbing sm:mt-10"
        >
          <div className="-ml-6 flex will-change-transform [backface-visibility:hidden] sm:-ml-8 lg:-ml-10">
            {items.map((item) => (
              <div
                key={item.style.id}
                className="min-w-0 shrink-0 flex-[0_0_88%] pl-6 sm:flex-[0_0_60%] sm:pl-8 md:flex-[0_0_46%] lg:flex-[0_0_380px] lg:pl-10"
              >
                <StyleCard data={item} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
});
