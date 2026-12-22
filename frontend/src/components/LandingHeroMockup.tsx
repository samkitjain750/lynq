import { PremiumDeviceMockup } from "@/components/templates/PremiumDeviceMockup";
import { previewForTemplateId } from "@/lib/identity-page-data";

/** Landing hero device — same real profile mockup as /templates */
export function LandingHeroMockup() {
  const config = previewForTemplateId("personal-brand");

  return (
    <div className="relative mx-auto flex w-full justify-center px-4">
      <div
        className="pointer-events-none absolute bottom-6 left-1/2 h-20 w-[72%] -translate-x-1/2 rounded-[100%] bg-slate-900/[0.08] blur-2xl"
        aria-hidden
      />
      <div className="relative z-10">
        <PremiumDeviceMockup
          config={config}
          templateId="personal-brand"
          size="hero"
          glow={false}
        />
        <div className="identity-hero-reflection" aria-hidden />
      </div>
    </div>
  );
}
