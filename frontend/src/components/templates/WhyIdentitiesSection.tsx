import { motion } from "framer-motion";
import { Check, X } from "lucide-react";

const ROWS = [
  { label: "Layout", generic: "Basic links", lynq: "Profession-specific layout" },
  { label: "Sections", generic: "Generic layout", lynq: "Optimized sections" },
  { label: "Conversion", generic: "One-size-fits-all", lynq: "Better conversion" },
  { label: "Purpose", generic: "Link list only", lynq: "Built for real use cases" },
];

export function WhyIdentitiesSection() {
  return (
    <section className="border-t border-border bg-muted/20 py-24 sm:py-32">
      <div className="mx-auto max-w-[1400px] px-6 sm:px-8">
        <motion.div
          className="mx-auto max-w-2xl text-center"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.5 }}
        >
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Why identities matter</h2>
          <p className="mt-4 text-lg text-muted-foreground">
            A generic link page makes visitors work. An identity guides them to the right action.
          </p>
        </motion.div>

        <motion.div
          className="mx-auto mt-14 max-w-4xl overflow-hidden rounded-3xl border border-border bg-card shadow-lg"
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.55, delay: 0.1 }}
        >
          <div className="grid grid-cols-3 border-b border-border bg-muted/40 text-sm font-semibold">
            <div className="px-6 py-4 text-muted-foreground" />
            <div className="border-l border-border px-6 py-4 text-center text-muted-foreground">
              Generic link page
            </div>
            <div className="border-l border-border bg-primary/5 px-6 py-4 text-center text-primary">
              LYNQ identity
            </div>
          </div>
          {ROWS.map((row, i) => (
            <div
              key={row.label}
              className={`grid grid-cols-3 text-sm ${i < ROWS.length - 1 ? "border-b border-border" : ""}`}
            >
              <div className="px-6 py-5 font-medium text-foreground">{row.label}</div>
              <div className="flex items-center justify-center gap-2 border-l border-border px-4 py-5 text-center text-muted-foreground">
                <X className="h-4 w-4 shrink-0 text-muted-foreground/60" />
                <span>{row.generic}</span>
              </div>
              <div className="flex items-center justify-center gap-2 border-l border-border bg-primary/[0.03] px-4 py-5 text-center font-medium text-foreground">
                <Check className="h-4 w-4 shrink-0 text-primary" />
                <span>{row.lynq}</span>
              </div>
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
