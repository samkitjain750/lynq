import { Eye } from "lucide-react";
import { motion } from "framer-motion";
import { PremiumDeviceMockup } from "@/components/templates/PremiumDeviceMockup";
import { previewForTemplateId } from "@/lib/identity-page-data";
import { LANDING_LIVE_EXAMPLES } from "@/lib/landing-data";
import { Button } from "@/components/ui/button";
import { LandingSectionHeader } from "@/components/landing/LandingSectionHeader";
import { cn } from "@/lib/utils";

type Props = {
  onPreview: (templateId: string) => void;
};

export function LandingLiveExamples({ onPreview }: Props) {
  return (
    <section className="bg-muted/30 py-16 sm:py-20 lg:py-24">
      <div className="container mx-auto px-4">
        <LandingSectionHeader
          title="See LYNQ in action"
          subtitle="Explore real profiles built with LYNQ."
        />

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:mt-16 lg:grid-cols-3 lg:gap-8">
          {LANDING_LIVE_EXAMPLES.map((example, index) => (
            <motion.article
              key={example.templateId}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.45, delay: index * 0.05 }}
              className={cn(
                "group flex flex-col overflow-hidden rounded-2xl border border-border bg-card",
                "shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg",
              )}
            >
              <div className="relative flex items-center justify-center bg-gradient-to-br from-slate-50 via-white to-slate-100 px-4 py-8">
                <span className="absolute left-4 top-4 rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-primary">
                  {example.badge}
                </span>
                <div className="transition-transform duration-300 group-hover:scale-[1.03]">
                  <PremiumDeviceMockup
                    config={previewForTemplateId(example.templateId)}
                    templateId={example.templateId}
                    size="grid"
                    glow={false}
                  />
                </div>
              </div>

              <div className="flex flex-1 flex-col p-5 sm:p-6">
                <h3 className="text-base font-semibold">{example.title}</h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">
                  {example.description}
                </p>
                <Button
                  type="button"
                  variant="ghost"
                  className="mt-4 h-10 w-fit rounded-full px-0 text-sm font-medium text-primary hover:bg-transparent hover:text-primary/80"
                  onClick={() => onPreview(example.templateId)}
                >
                  View Example
                  <Eye className="ml-1.5 h-3.5 w-3.5" />
                </Button>
              </div>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}
