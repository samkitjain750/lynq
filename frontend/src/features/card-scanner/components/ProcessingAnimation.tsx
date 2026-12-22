import { cn } from "@/lib/utils";
import { Loader2 } from "lucide-react";

const STEPS = [
  { key: "preparing", label: "Preparing card..." },
  { key: "reading", label: "Reading information..." },
  { key: "analyzing", label: "Analyzing card..." },
] as const;

export function ProcessingAnimation({ activeIndex }: { activeIndex: number }) {
  return (
    <div className="flex flex-col items-center justify-center gap-8 py-16">
      <div className="relative h-24 w-24">
        <div className="absolute inset-0 animate-ping rounded-2xl bg-primary/10" />
        <div className="relative flex h-24 w-24 items-center justify-center rounded-2xl border border-primary/20 bg-white shadow-sm dark:bg-card">
          <Loader2 className="h-10 w-10 animate-spin text-primary" />
        </div>
      </div>
      <div className="w-full max-w-sm space-y-3">
        {STEPS.map((step, i) => (
          <div
            key={step.key}
            className={cn(
              "flex items-center gap-3 rounded-xl border px-4 py-3 text-sm transition-all duration-500",
              i <= activeIndex
                ? "border-primary/30 bg-primary/5 text-[#083060] dark:text-foreground"
                : "border-transparent bg-muted/40 text-muted-foreground",
            )}
          >
            <span
              className={cn(
                "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                i < activeIndex
                  ? "bg-primary text-primary-foreground"
                  : i === activeIndex
                    ? "bg-primary/20 text-primary"
                    : "bg-muted text-muted-foreground",
              )}
            >
              {i < activeIndex ? "✓" : i + 1}
            </span>
            <span className={cn(i === activeIndex && "font-medium")}>{step.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
