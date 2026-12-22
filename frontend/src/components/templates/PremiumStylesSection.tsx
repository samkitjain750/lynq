import { forwardRef } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, Sparkles } from "lucide-react";
import { PREMIUM_STYLE_TEMPLATES, premiumStylePreview } from "@/lib/identity-gallery";
import { registerUrlForTemplate } from "@/lib/page-templates";
import { IdentityPhonePreview } from "@/components/templates/IdentityPhonePreview";
import { Button } from "@/components/ui/button";

export const PremiumStylesSection = forwardRef<HTMLElement>(function PremiumStylesSection(_, ref) {
  return (
    <section ref={ref} className="border-t border-border py-24 sm:py-32">
      <div className="mx-auto max-w-[1400px] px-6 sm:px-8">
        <motion.div
          className="max-w-2xl"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
        >
          <p className="text-xs font-semibold uppercase tracking-wider text-violet-600 dark:text-violet-400">
            Visual skins
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Premium styles</h2>
          <p className="mt-4 text-lg text-muted-foreground">
            These are visual themes — not identities. Apply any style on top of your chosen profession layout.
          </p>
        </motion.div>

        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {PREMIUM_STYLE_TEMPLATES.map((template, i) => {
            const preview = premiumStylePreview(template.id);
            if (!preview) return null;
            const { styleNote, ...config } = preview;

            return (
              <motion.article
                key={template.id}
                className="group flex flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-sm transition hover:shadow-xl hover:shadow-violet-500/5"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-40px" }}
                transition={{ delay: i * 0.06, duration: 0.45 }}
                whileHover={{ y: -4 }}
              >
                <div className="flex items-center justify-center bg-muted/30 p-8">
                  <IdentityPhonePreview
                    config={config}
                    size="md"
                    glassButtons={template.id === "glassmorphism" || template.id === "arc-style"}
                  />
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <div className="mb-2 flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-violet-500" />
                    <span className="text-[10px] font-semibold uppercase tracking-wide text-violet-600 dark:text-violet-400">
                      Pro
                    </span>
                  </div>
                  <h3 className="text-lg font-bold">{template.name}</h3>
                  <p className="mt-1 flex-1 text-sm text-muted-foreground">{styleNote}</p>
                  <Button asChild variant="outline" size="sm" className="mt-4 w-full rounded-full">
                    <Link to={registerUrlForTemplate(template.id)}>
                      Use style
                      <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                    </Link>
                  </Button>
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
});
