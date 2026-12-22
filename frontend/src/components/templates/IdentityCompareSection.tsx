import { motion } from "framer-motion";
import { Check, X, Zap } from "lucide-react";
import { IdentitySectionHeader } from "@/components/templates/IdentitySectionHeader";
import { COMPARISON_ROWS } from "@/lib/identity-page-data";
import { cn } from "@/lib/utils";
import { IP, IP_SPACE, IP_TYPE } from "@/lib/identity-page-tokens";

export function IdentityCompareSection() {
  return (
    <section className={cn("bg-[#F8FAFC]", IP_SPACE.section)}>
      <div className="mx-auto max-w-[1400px] px-6 sm:px-8">
        <IdentitySectionHeader
          eyebrow="COMPARE"
          title="Why identities matter"
          description="Traditional link-in-bio vs a purpose-built LYNQ identity system."
        />

        <div className={cn("mt-16 grid lg:grid-cols-2", IP_SPACE.grid)}>
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className={cn("rounded-[24px] border border-slate-200 bg-white shadow-sm", IP_SPACE.card)}
          >
            <div className="mb-8 flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100">
                <X className="h-5 w-5" style={{ color: IP.muted }} />
              </div>
              <h3 className="text-xl font-bold" style={{ color: IP.muted }}>
                Traditional link-in-bio
              </h3>
            </div>
            <ul className="space-y-5">
              {COMPARISON_ROWS.map((row) => (
                <li key={row.label} className="flex items-start gap-3">
                  <X className="mt-1 h-4 w-4 shrink-0" style={{ color: IP.muted }} />
                  <div>
                    <p className="font-semibold" style={{ color: IP.body }}>
                      {row.label}
                    </p>
                    <p className={cn("mt-0.5", IP_TYPE.feature)} style={{ color: IP.muted }}>
                      {row.traditional}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className={cn(
              "rounded-[24px] border border-[#6D4AFF]/20 bg-gradient-to-br from-white to-[#6D4AFF]/5 shadow-[0_20px_48px_-12px_rgba(109,74,255,0.15)]",
              IP_SPACE.card,
            )}
          >
            <div className="mb-8 flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#6D4AFF]/10">
                <Zap className="h-5 w-5" style={{ color: IP.link }} />
              </div>
              <h3 className="text-xl font-bold" style={{ color: IP.heading }}>
                LYNQ identity system
              </h3>
            </div>
            <ul className="space-y-5">
              {COMPARISON_ROWS.map((row) => (
                <li key={row.label} className="flex items-start gap-3">
                  <Check className="mt-1 h-4 w-4 shrink-0" style={{ color: IP.link }} strokeWidth={2.5} />
                  <div>
                    <p className="font-semibold" style={{ color: IP.heading }}>
                      {row.label}
                    </p>
                    <p className={cn("mt-0.5", IP_TYPE.feature)} style={{ color: IP.body }}>
                      {row.lynq}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
