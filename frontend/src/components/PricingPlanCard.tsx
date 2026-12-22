import { Link } from "react-router-dom";
import type { PricingPlan } from "@/lib/pricing";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Props = {
  plan: PricingPlan;
  variant?: "compact" | "full";
};

export function PricingPlanCard({ plan, variant = "full" }: Props) {
  const featured = plan.featured;

  if (variant === "compact") {
    return (
      <div className="flex flex-col items-center rounded-xl border border-border bg-card px-3 py-4 text-center transition hover:border-primary/20">
        <span className="text-sm font-semibold text-foreground">
          {plan.name}
        </span>
        <span className="mt-1 text-lg font-bold text-foreground">
          {plan.price}
          {plan.period && <span className="text-xs font-normal text-muted-foreground">{plan.period}</span>}
          {plan.note && !plan.period && (
            <span className="text-xs font-normal text-muted-foreground"> {plan.note}</span>
          )}
        </span>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "lynq-glass flex h-full flex-col rounded-xl border p-8",
        featured ? "border-primary/40 shadow-[0_0_24px_rgb(74_108_255_/_0.1)]" : "border-border",
      )}
    >
      <h3 className={cn("text-2xl font-semibold", featured ? "lynq-gradient-text" : "text-foreground")}>
        {plan.name}
      </h3>
      <div className="mt-2 text-4xl font-bold text-foreground">
        {plan.price}
        {plan.period ? (
          <span className="text-base font-normal text-muted-foreground">{plan.period}</span>
        ) : plan.note ? (
          <span className="text-base font-normal text-muted-foreground"> {plan.note}</span>
        ) : null}
      </div>
      <ul className="mt-6 flex-1 space-y-3">
        {plan.features.map((f) => (
          <li key={f} className="flex items-center gap-2 text-sm text-muted-foreground">
            <Check className="h-4 w-4 shrink-0 text-primary" />
            {f}
          </li>
        ))}
      </ul>
      <Button
        asChild
        className="mt-8 w-full"
        variant={featured ? "brand" : "secondary"}
        size="lg"
      >
        <Link to={plan.href}>{plan.cta}</Link>
      </Button>
    </div>
  );
}
