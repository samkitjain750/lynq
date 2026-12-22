import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { SiteHeader } from "@/components/SiteHeader";
import { Button } from "@/components/ui/button";
import { PrefixedInput } from "@/components/ui/PrefixedInput";
import { ArrowRight, Sparkles } from "lucide-react";
import { publicSiteHost } from "@/lib/site";
import { BRAND } from "@/lib/branding";
import { SiteFooter } from "@/components/SiteFooter";
import { LandingHeroMockup } from "@/components/LandingHeroMockup";
import { LandingIdentityGrid } from "@/components/landing/LandingIdentityGrid";
import { LandingLiveExamples } from "@/components/landing/LandingLiveExamples";
import { LandingDigitalCard } from "@/components/landing/LandingDigitalCard";
import { LandingFaq } from "@/components/landing/LandingFaq";
import { LandingFinalCta } from "@/components/landing/LandingFinalCta";
import { IdentityPreviewModal } from "@/components/templates/IdentityPreviewModal";
import { templateById } from "@/lib/identity-page-data";

export default function LandingPage() {
  const [username, setUsername] = useState("");
  const [previewId, setPreviewId] = useState<string | null>(null);
  const navigate = useNavigate();
  const previewTemplate = previewId ? templateById(previewId) ?? null : null;

  return (
    <div className="min-h-screen overflow-x-hidden bg-background text-foreground">
      <SiteHeader />

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border">
        <div className="absolute inset-0 -z-10 lynq-hero-glow" />
        <div className="container mx-auto grid items-center gap-10 px-4 py-12 sm:gap-14 sm:py-16 lg:grid-cols-2 lg:gap-12 lg:py-28">
          <div className="flex w-full min-w-0 flex-col justify-center">
            <span className="mb-4 inline-flex w-fit items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
              <Sparkles className="h-3 w-3 text-primary" /> Your digital headquarters
            </span>
            <h1 className="lynq-hero font-bold sm:text-6xl lg:text-7xl">
              <span className="lynq-gradient-text">Just LYNQ It.</span>
              <br />
              <span className="text-foreground">One profile. Unlimited possibilities.</span>
            </h1>
            <p className="mt-6 max-w-lg text-lg text-muted-foreground">
              {BRAND.name} is a complete digital identity platform — link-in-bio, digital business cards,
              NFC & QR, lead capture, analytics, and purpose-built identity templates.
            </p>
            <form
              className="mt-8 flex w-full max-w-lg flex-col gap-3 lg:flex-row lg:items-stretch"
              onSubmit={(e) => {
                e.preventDefault();
                navigate(`/register${username ? `?username=${encodeURIComponent(username)}` : ""}`);
              }}
            >
              <PrefixedInput
                prefix={`${publicSiteHost()}/`}
                value={username}
                onChange={setUsername}
                placeholder="yourname"
                className="min-w-0 w-full shrink-0 lg:flex-1"
              />
              <Button
                type="submit"
                size="lg"
                variant="brand"
                className="h-16 w-full shrink-0 rounded-[14px] lg:h-11 lg:w-auto lg:rounded-md lg:px-6"
              >
                Get started <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </form>
            <p className="mt-3 text-xs text-muted-foreground">Free to start · Enterprise-ready · No credit card</p>
          </div>
          <LandingHeroMockup />
        </div>
      </section>

      <LandingIdentityGrid onPreview={setPreviewId} />
      <LandingLiveExamples onPreview={setPreviewId} />
      <LandingDigitalCard />
      <LandingFaq />
      <LandingFinalCta />

      <SiteFooter />

      <IdentityPreviewModal template={previewTemplate} onClose={() => setPreviewId(null)} />
    </div>
  );
}
