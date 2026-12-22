import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { PremiumDeviceMockup } from "@/components/templates/PremiumDeviceMockup";
import { IdentitySectionHeader } from "@/components/templates/IdentitySectionHeader";
import { SHOWCASE_BLOCKS, previewForTemplateId, templateById } from "@/lib/identity-page-data";
import { registerUrlForTemplate } from "@/lib/page-templates";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { IP, IP_SPACE, IP_TYPE } from "@/lib/identity-page-tokens";

export function IdentityShowcaseSection() {
  return (
    <section className={cn("border-t border-slate-200 bg-white", IP_SPACE.section)}>
      <div className="mx-auto max-w-[1400px] px-6 sm:px-8">
        <IdentitySectionHeader
          eyebrow="SHOWCASE"
          title="Purpose-built for every use case"
          description="Deep-dive into identities designed for real professions — not generic link lists."
        />

        <div className="mt-12 space-y-16 sm:mt-20 sm:space-y-24 lg:mt-24 lg:space-y-32">
          {SHOWCASE_BLOCKS.map((block) => {
            const template = templateById(block.id);
            if (!template) return null;

            return (
              <motion.div
                key={block.id}
                initial={{ opacity: 0, y: 32 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-80px" }}
                transition={{ duration: 0.55 }}
                className={cn(
                  "grid items-center gap-12 lg:grid-cols-2 lg:gap-20",
                  block.reverse && "lg:[&>div:first-child]:order-2",
                )}
              >
                <div className="flex justify-center px-4">
                  <PremiumDeviceMockup
                    config={previewForTemplateId(block.id)}
                    templateId={block.id}
                    size="showcase"
                  />
                </div>
                <div className="lg:py-4">
                  <p className={IP_TYPE.eyebrow} style={{ color: IP.link }}>
                    {template.name}
                  </p>
                  <h3 className={cn("mt-4", IP_TYPE.section)} style={{ color: IP.heading }}>
                    {block.headline}
                  </h3>
                  <ul className="mt-8 space-y-3">
                    {block.features.map((f) => (
                      <li
                        key={f}
                        className={cn("flex items-center gap-3", IP_TYPE.feature)}
                        style={{ color: IP.body }}
                      >
                        <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: IP.link }} />
                        {f}
                      </li>
                    ))}
                  </ul>
                  <Button
                    asChild
                    variant="outline"
                    className="mt-10 h-11 rounded-full border-slate-300 px-6 text-[15px] font-medium"
                    style={{ color: IP.heading }}
                  >
                    <Link to={registerUrlForTemplate(block.id)}>
                      View live example
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Link>
                  </Button>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
