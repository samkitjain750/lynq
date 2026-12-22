import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { IdentityHeroShowcase } from "@/components/templates/IdentityHeroShowcase";
import { cn } from "@/lib/utils";
import { IP, IP_TYPE } from "@/lib/identity-page-tokens";

type Props = { onExplore: () => void };

export function IdentitySystemHero({ onExplore }: Props) {
  return (
    <section className="relative flex min-h-[calc(100svh-4rem)] flex-col justify-center overflow-x-hidden border-b border-slate-200 bg-[#F8FAFC] py-12 sm:py-14 lg:py-16">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-32 top-0 h-[500px] w-[500px] rounded-full bg-[#6D4AFF]/8 blur-[100px]" />
        <div className="absolute right-0 top-20 h-[400px] w-[400px] rounded-full bg-[#3BA8FF]/8 blur-[90px]" />
      </div>

      <div className="relative mx-auto grid max-w-[1400px] items-start gap-16 px-6 sm:gap-14 sm:px-8 lg:grid-cols-2 lg:items-center lg:gap-12 xl:gap-16">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        >
          <p className={IP_TYPE.eyebrow} style={{ color: IP.link }}>
            IDENTITY SYSTEM
          </p>
          <h1 className={cn("mt-5", IP_TYPE.hero)} style={{ color: IP.heading }}>
            Don&apos;t pick a theme.
            <br />
            <span className="bg-gradient-to-r from-[#6D4AFF] to-[#3BA8FF] bg-clip-text text-transparent">
              Pick your identity.
            </span>
          </h1>
          <p className={cn("mt-4 max-w-lg", IP_TYPE.body)} style={{ color: IP.body }}>
            Build a profile designed for your profession, audience and goals.
          </p>
          <p className={cn("mt-2 max-w-lg", IP_TYPE.body)} style={{ color: IP.muted }}>
            From creators and businesses to weddings, events and portfolios.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:mt-8 sm:flex-row sm:flex-wrap sm:gap-4">
            <Button
              size="lg"
              className="h-12 rounded-full px-8 text-base"
              style={{ backgroundColor: IP.link }}
              onClick={onExplore}
            >
              Explore identities
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="h-12 rounded-full border-slate-300 px-8 text-base font-medium"
              style={{ color: IP.heading }}
            >
              <Link to="/register">Create your LYNQ</Link>
            </Button>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 mt-4 w-full sm:mt-6 lg:mt-0"
        >
          <IdentityHeroShowcase />
        </motion.div>
      </div>
    </section>
  );
}
