import { useRef } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ChevronDown, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { IdentityPhonePreview } from "@/components/templates/IdentityPhonePreview";
import { galleryMetaFor } from "@/lib/identity-gallery";
import { PAGE_TEMPLATES } from "@/lib/page-templates";

type Props = {
  onExplore: () => void;
};

const heroPreviews = ["business-card", "creator-pro", "wedding-couple"].map((id) => {
  const t = PAGE_TEMPLATES.find((x) => x.id === id)!;
  return galleryMetaFor(t).preview;
});

export function IdentityGalleryHero({ onExplore }: Props) {
  return (
    <section className="relative overflow-hidden border-b border-border">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-32 top-0 h-[480px] w-[480px] rounded-full bg-[#4a6cff]/20 blur-[100px]" />
        <div className="absolute -right-24 top-20 h-[400px] w-[400px] rounded-full bg-[#7a3cff]/15 blur-[90px]" />
        <div className="absolute bottom-0 left-1/2 h-[300px] w-[600px] -translate-x-1/2 rounded-full bg-[#3ccbff]/10 blur-[80px]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_-20%,rgba(74,108,255,0.12),transparent)]" />
      </div>

      <div className="relative mx-auto max-w-[1400px] px-6 pb-24 pt-20 sm:px-8 sm:pb-32 sm:pt-28 lg:pt-32">
        <div className="grid items-center gap-16 lg:grid-cols-[1.1fr_0.9fr] lg:gap-12">
          <motion.div
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          >
            <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-primary">
              <Sparkles className="h-3.5 w-3.5" />
              LYNQ Identities
            </p>
            <h1 className="max-w-2xl text-4xl font-bold leading-[1.08] tracking-tight text-foreground sm:text-5xl lg:text-6xl">
              Don&apos;t pick a theme.
              <br />
              <span className="bg-gradient-to-r from-[#3ccbff] via-[#4a6cff] to-[#7a3cff] bg-clip-text text-transparent">
                Pick your identity.
              </span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground sm:text-xl">
              Every identity includes optimized layouts, sections, and actions designed for specific
              professions and use cases.
            </p>
            <p className="mt-3 text-sm text-muted-foreground/80">
              <span className="font-medium text-foreground">Identity</span> = profession &middot;{" "}
              <span className="font-medium text-foreground">Theme</span> = visual style
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-4">
              <Button size="lg" variant="brand" className="h-12 rounded-full px-8 text-base" onClick={onExplore}>
                Explore identities
                <ChevronDown className="ml-2 h-4 w-4" />
              </Button>
              <Button asChild size="lg" variant="outline" className="h-12 rounded-full px-8">
                <Link to="/register?template=business-card">Start free</Link>
              </Button>
            </div>
          </motion.div>

          <motion.div
            className="relative mx-auto flex w-full max-w-md items-end justify-center gap-3 sm:gap-4 lg:max-w-none lg:justify-end"
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
          >
            <motion.div
              className="relative z-10 -rotate-6"
              animate={{ y: [0, -8, 0] }}
              transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
            >
              <IdentityPhonePreview config={heroPreviews[0]} size="md" />
            </motion.div>
            <motion.div
              className="relative z-20"
              animate={{ y: [0, -12, 0] }}
              transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut", delay: 0.3 }}
            >
              <IdentityPhonePreview config={heroPreviews[1]} size="lg" />
            </motion.div>
            <motion.div
              className="relative z-10 rotate-6"
              animate={{ y: [0, -6, 0] }}
              transition={{ duration: 5.5, repeat: Infinity, ease: "easeInOut", delay: 0.6 }}
            >
              <IdentityPhonePreview config={heroPreviews[2]} size="md" />
            </motion.div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
