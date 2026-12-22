import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { X, ArrowRight } from "lucide-react";
import type { PageTemplate } from "@/lib/page-templates";
import { registerUrlForTemplate } from "@/lib/page-templates";
import { galleryMetaFor } from "@/lib/identity-gallery";
import { PremiumDeviceMockup } from "@/components/templates/PremiumDeviceMockup";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { IP, IP_TYPE } from "@/lib/identity-page-tokens";

type Props = {
  template: PageTemplate | null;
  onClose: () => void;
};

export function IdentityPreviewModal({ template, onClose }: Props) {
  const meta = template ? galleryMetaFor(template) : null;

  return (
    <AnimatePresence>
      {template && meta && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.button
            type="button"
            className="absolute inset-0 bg-[#0F172A]/50 backdrop-blur-md"
            aria-label="Close preview"
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-modal
            aria-labelledby="identity-preview-title"
            className="relative z-10 flex max-h-[min(90vh,720px)] w-full max-w-3xl flex-col overflow-hidden rounded-[24px] border border-slate-200/80 bg-white shadow-2xl sm:max-h-[min(88vh,680px)] lg:max-h-[min(90vh,640px)] lg:max-w-4xl lg:flex-row"
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 320, damping: 28 }}
          >
            <button
              type="button"
              onClick={onClose}
              className="absolute right-4 top-4 z-30 flex h-9 w-9 items-center justify-center rounded-full border border-white/30 bg-black/20 text-white backdrop-blur-sm transition hover:bg-black/35 lg:right-5 lg:top-5"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>

            <div
              className="relative flex shrink-0 items-center justify-center overflow-hidden px-6 py-10 sm:py-12 lg:min-h-0 lg:w-[42%] lg:px-8"
              style={{ background: meta.preview.bg }}
            >
              <div
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(255,255,255,0.14),transparent_68%)]"
                aria-hidden
              />
              <div className="pointer-events-none absolute inset-0 bg-black/10" aria-hidden />
              <PremiumDeviceMockup
                config={meta.preview}
                templateId={template.id}
                size="modal"
                glow={false}
                className="relative z-10"
              />
            </div>

            <div className="flex min-h-0 flex-1 flex-col overflow-y-auto bg-white p-6 sm:p-8 lg:p-9">
              <h2 id="identity-preview-title" className={IP_TYPE.card} style={{ color: IP.heading }}>
                {template.name}
              </h2>
              <p className={cn("mt-3", IP_TYPE.body)} style={{ color: IP.body }}>
                {meta.description}
              </p>
              <ul className="mt-5 flex flex-wrap gap-2">
                {meta.featurePills.map((pill) => (
                  <li
                    key={pill}
                    className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm font-medium"
                    style={{ color: IP.body }}
                  >
                    {pill}
                  </li>
                ))}
              </ul>
              <div className="mt-auto grid grid-cols-1 gap-3 pt-8 sm:grid-cols-2">
                <Button
                  asChild
                  className="h-11 rounded-full"
                  style={{ backgroundColor: IP.link }}
                >
                  <Link to={registerUrlForTemplate(template.id)}>
                    Use identity
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="h-11 rounded-full border-slate-300"
                  style={{ color: IP.heading }}
                  onClick={onClose}
                >
                  Close
                </Button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
