import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const PLANS = ["free", "pro", "business", "enterprise"] as const;
export type PlanTier = (typeof PLANS)[number];

type Props = {
  plan: PlanTier;
  className?: string;
};

const LABELS: Record<PlanTier, string> = {
  free: "Free",
  pro: "Pro",
  business: "Business",
  enterprise: "Enterprise",
};

export function PlanBadge({ plan, className }: Props) {
  return (
    <Badge variant={plan} className={cn("uppercase tracking-wide", className)}>
      {LABELS[plan]}
    </Badge>
  );
}
