import { Link } from "react-router-dom";
import { ArrowRight, Eye } from "lucide-react";
import { motion } from "framer-motion";
import { PremiumDeviceMockup } from "@/components/templates/PremiumDeviceMockup";
import { previewForTemplateId } from "@/lib/identity-page-data";
import { PAGE_TEMPLATES, registerUrlForTemplate } from "@/lib/page-templates";
import { LANDING_IDENTITY_IDS } from "@/lib/landing-data";
import { Button } from "@/components/ui/button";
import { LandingSectionHeader } from "@/components/landing/LandingSectionHeader";
import { cn } from "@/lib/utils";

type Props = {
  onPreview: (templateId: string) => void;
};

export function LandingIdentityGrid({ onPreview }: Props) {
  return (
    <section className="border-b border-border bg-background py-16 sm:py-20 lg:py-24">
      <div className="container mx-auto px-4">
        <LandingSectionHeader
          title="Pick your identity, not your theme"
          subtitle="Purpose-built profiles for creators, professionals, businesses, weddings, events and more."
        />

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:mt-16 lg:grid-cols-3 lg:gap-8">
          {LANDING_IDENTITY_IDS.map((id, index) => {
            const template = PAGE_TEMPLATES.find((t) => t.id === id);
            if (!template) return null;

            return (
              <motion.article
                key={id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-40px" }}
                transition={{ duration: 0.45, delay: index * 0.05 }}
                className={cn(
                  "group flex flex-col overflow-hidden rounded-2xl border border-border bg-card",
                  "shadow-[0_4px_24px_-8px_rgba(15,23,42,0.08)]",
                  "transition-all duration-300 hover:-translate-y-1",
                  "hover:shadow-[0_24px_48px_-12px_rgba(109,74,255,0.18)]",
                  "hover:ring-1 hover:ring-primary/20",
                )}
              >
                <div className="relative flex items-center justify-center overflow-hidden bg-gradient-to-b from-slate-50 to-slate-100/80 px-6 py-10">
                  <div
                    className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                    aria-hidden
                    style={{
                      background:
                        "radial-gradient(ellipse at center, rgba(109,74,255,0.12) 0%, transparent 70%)",
                    }}
                  />
                  <div className="relative z-10 transition-transform duration-300 group-hover:scale-[1.04]">
                    <PremiumDeviceMockup
                      config={previewForTemplateId(id)}
                      templateId={id}
                      size="grid"
                      glow={false}
                    />
                  </div>
                </div>

                <div className="flex flex-1 flex-col p-5 sm:p-6">
                  <h3 className="text-lg font-semibold tracking-tight">{template.name}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{template.tagline}</p>
                  <div className="mt-5 grid grid-cols-2 gap-2.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-10 rounded-full text-sm"
                      onClick={() => onPreview(id)}
                    >
                      <Eye className="mr-1.5 h-3.5 w-3.5" />
                      Preview
                    </Button>
                    <Button asChild size="sm" variant="brand" className="h-10 rounded-full text-sm">
                      <Link to={registerUrlForTemplate(id)}>
                        Use Identity
                        <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                      </Link>
                    </Button>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>

        <div className="mt-12 text-center">
          <Button asChild variant="outline" size="lg" className="rounded-full px-8">
            <Link to="/templates">
              Explore All Identities
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
