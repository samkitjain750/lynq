import { motion } from "framer-motion";
import { BarChart3, Link2, QrCode, Users } from "lucide-react";
import { cn } from "@/lib/utils";

const FEATURES = [
  {
    icon: Link2,
    title: "One Profile",
    description: "Bring all your links, socials and contact details together.",
  },
  {
    icon: QrCode,
    title: "QR Sharing",
    description: "Share your profile instantly using custom QR codes.",
  },
  {
    icon: BarChart3,
    title: "Analytics",
    description: "Track profile views, clicks and audience engagement.",
  },
  {
    icon: Users,
    title: "Lead Collection",
    description: "Capture inquiries, leads and customer information.",
  },
] as const;

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.08, delayChildren: 0.15 },
  },
};

const item = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] as const } },
};

type Props = {
  compact?: boolean;
};

export function AuthBenefitsPanel({ compact = false }: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] as const, delay: 0.1 }}
      className={cn("w-full", compact ? "max-w-lg mx-auto" : "max-w-xl")}
    >
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-primary">Why LYNQ</p>
      <h2
        className={cn(
          "mt-4 font-bold tracking-tight text-foreground",
          compact ? "text-2xl" : "text-3xl sm:text-[2.25rem] sm:leading-tight",
        )}
      >
        Everything you need in one link.
      </h2>
      <p className={cn("mt-4 leading-relaxed text-muted-foreground", compact ? "text-sm" : "text-base")}>
        Create a professional digital identity, share it anywhere, and grow your audience with powerful tools built
        for modern creators and businesses.
      </p>

      <motion.div
        variants={container}
        initial="hidden"
        animate="show"
        className={cn("grid gap-3", compact ? "mt-6 sm:grid-cols-2" : "mt-8 sm:grid-cols-2")}
      >
        {FEATURES.map((feature) => (
          <motion.div
            key={feature.title}
            variants={item}
            whileHover={{ y: -2, transition: { duration: 0.2 } }}
            className="auth-feature-card group rounded-2xl border border-border bg-card p-5 transition-colors hover:border-primary/25"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-primary/5 text-primary transition group-hover:shadow-[0_0_24px_rgba(74,108,255,0.12)]">
              <feature.icon className="h-5 w-5" strokeWidth={1.75} />
            </div>
            <h3 className="mt-4 text-base font-semibold text-foreground">{feature.title}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{feature.description}</p>
          </motion.div>
        ))}
      </motion.div>
    </motion.div>
  );
}
