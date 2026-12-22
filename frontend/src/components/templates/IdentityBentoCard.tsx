import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, Eye, Sparkles } from "lucide-react";
import type { PageTemplate } from "@/lib/page-templates";
import { registerUrlForTemplate } from "@/lib/page-templates";
import {
  badgeLabel,
  bentoGridClass,
  galleryMetaFor,
  type IdentityBadge,
} from "@/lib/identity-gallery";
import { IdentityPhonePreview } from "@/components/templates/IdentityPhonePreview";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const BADGE_STYLES: Record<IdentityBadge, string> = {
  "most-popular": "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  trending: "bg-orange-500/15 text-orange-700 dark:text-orange-300",
  new: "bg-sky-500/15 text-sky-700 dark:text-sky-300",
  free: "bg-slate-500/10 text-slate-600 dark:text-slate-300",
  premium: "bg-violet-500/15 text-violet-700 dark:text-violet-300",
  exclusive: "bg-amber-500/15 text-amber-800 dark:text-amber-300",
  recommended: "bg-sky-500/15 text-sky-700 dark:text-sky-300",
};

type Props = {
  template: PageTemplate;
  index: number;
  onPreview: (template: PageTemplate) => void;
};

export function IdentityBentoCard({ template, index, onPreview }: Props) {
  const meta = galleryMetaFor(template);
  const isLarge = meta.bentoSize === "large";

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.45, delay: index * 0.04, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        "group relative flex min-h-[320px] flex-col overflow-hidden rounded-3xl border border-border/80 bg-card shadow-sm transition-shadow duration-300 hover:shadow-xl hover:shadow-primary/5",
        bentoGridClass(meta.bentoSize),
        isLarge && "min-h-[420px] lg:min-h-[480px]",
      )}
    >
      <div
        className={cn(
          "pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full opacity-40 blur-3xl transition-opacity group-hover:opacity-70",
        )}
        style={{ background: meta.preview.avatarGradient }}
      />

      <div
        className={cn(
          "relative flex flex-1 flex-col",
          isLarge ? "lg:flex-row lg:items-stretch" : "items-stretch",
        )}
      >
        <div
          className={cn(
            "relative flex items-center justify-center overflow-hidden",
            isLarge ? "min-h-[200px] flex-1 bg-muted/30 p-8 lg:min-h-0" : "min-h-[180px] bg-muted/20 p-6",
          )}
        >
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(74,108,255,0.08),transparent_70%)]" />
          <motion.div
            className="relative"
            whileHover={{ y: -6, scale: 1.02 }}
            transition={{ type: "spring", stiffness: 300, damping: 22 }}
          >
            <IdentityPhonePreview
              config={meta.preview}
              size={isLarge ? "lg" : "md"}
              glassButtons={template.id === "glassmorphism"}
            />
          </motion.div>
        </div>

        <div className={cn("relative flex flex-1 flex-col p-6", isLarge && "lg:max-w-[52%] lg:justify-center lg:p-8")}>
          <div className="mb-3 flex flex-wrap gap-1.5">
            {meta.badges?.map((badge) => (
              <span
                key={badge}
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
                  BADGE_STYLES[badge],
                )}
              >
                {badge === "premium" && <Sparkles className="h-3 w-3" />}
                {badgeLabel(badge)}
              </span>
            ))}
            {template.proOnly && !meta.badges?.includes("premium") && (
              <span className="rounded-full bg-violet-500/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-violet-700 dark:text-violet-300">
                Pro
              </span>
            )}
          </div>

          <h3 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">{template.name}</h3>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{meta.description}</p>

          <div className="mt-4 flex flex-wrap gap-1.5">
            {meta.featurePills.map((pill) => (
              <span
                key={pill}
                className="rounded-full border border-border/80 bg-background/80 px-2.5 py-1 text-xs font-medium text-foreground/80"
              >
                {pill}
              </span>
            ))}
          </div>

          <div className="mt-auto flex flex-wrap gap-2 pt-6">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="rounded-full"
              onClick={() => onPreview(template)}
            >
              <Eye className="mr-1.5 h-3.5 w-3.5" />
              Preview
            </Button>
            <Button asChild size="sm" variant="brand" className="rounded-full">
              <Link to={registerUrlForTemplate(template.id)}>
                Use identity
                <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </motion.article>
  );
}
