import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { type SubscriptionPlan, type UserSubscription, formatMoney } from "@/lib/platform";
import { usePlatformFeatures } from "@/contexts/PlatformFeaturesContext";
import { PlatformDisabled } from "@/components/admin/PlatformDisabled";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Check, CreditCard } from "lucide-react";
import { BRAND } from "@/lib/branding";

export default function BillingPage() {
  const { isEnabled } = usePlatformFeatures();
  if (!isEnabled("billing")) return <PlatformDisabled feature="Billing" />;
  return <BillingContent />;
}

function BillingContent() {
  const qc = useQueryClient();

  const { data: plans = [], isLoading: plansLoading } = useQuery({
    queryKey: ["billing-plans"],
    queryFn: async () => (await api.get<{ plans: SubscriptionPlan[] }>("/platform/billing/plans")).data.plans,
  });

  const { data: subscription, isLoading: subLoading } = useQuery({
    queryKey: ["billing-subscription"],
    queryFn: async () => (await api.get<{ subscription: UserSubscription | null }>("/platform/billing/subscription")).data.subscription,
  });

  const subscribe = useMutation({
    mutationFn: async (planSlug: string) => {
      await api.post("/platform/billing/subscribe", { plan_slug: planSlug });
    },
    onSuccess: () => {
      toast.success("Plan updated");
      qc.invalidateQueries({ queryKey: ["billing-subscription"] });
    },
    onError: (err) => {
      toast.error((err as { response?: { data?: { error?: string } } }).response?.data?.error ?? "Subscribe failed");
    },
  });

  if (plansLoading || subLoading) return <div className="h-64 animate-pulse rounded-xl bg-muted" />;

  return (
    <div>
      <h1 className="text-2xl font-bold">Billing & Plans</h1>
      <p className="mt-1 text-muted-foreground">Manage your {BRAND.name} subscription. Payment integration (Razorpay/Stripe) coming next.</p>

      {subscription && (
        <Card className="mt-6 flex items-center gap-4 p-6">
          <CreditCard className="h-8 w-8 text-brand" />
          <div>
            <p className="text-sm text-muted-foreground">Current plan</p>
            <p className="text-lg font-semibold">{subscription.plan_name}</p>
            <Badge className="mt-1 capitalize">{subscription.status}</Badge>
          </div>
        </Card>
      )}

      <div className="mt-8 grid gap-6 md:grid-cols-3">
        {plans.map((plan) => {
          const features = Array.isArray(plan.features_json) ? plan.features_json : [];
          const isCurrent = subscription?.plan_slug === plan.slug;
          return (
            <Card key={plan.id} className={`flex flex-col p-6 ${isCurrent ? "ring-2 ring-brand" : ""}`}>
              <h2 className="text-lg font-bold">{plan.name}</h2>
              <p className="mt-2 text-3xl font-bold">
                {plan.price_cents === 0 ? "Free" : formatMoney(plan.price_cents, plan.currency)}
                {plan.price_cents > 0 && <span className="text-sm font-normal text-muted-foreground">/mo</span>}
              </p>
              <ul className="mt-4 flex-1 space-y-2 text-sm">
                {features.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                    {f}
                  </li>
                ))}
              </ul>
              <Button
                className="mt-6 w-full"
                variant={isCurrent ? "secondary" : "default"}
                disabled={isCurrent || subscribe.isPending}
                onClick={() => subscribe.mutate(plan.slug)}
              >
                {isCurrent ? "Current plan" : plan.price_cents === 0 ? "Switch to Free" : "Choose plan"}
              </Button>
            </Card>
          );
        })}
      </div>

      <p className="mt-6 text-xs text-muted-foreground">
        Demo mode: plan changes are recorded instantly without payment. Wire Razorpay/Stripe webhooks to `/api/platform/billing` when ready.
      </p>
    </div>
  );
}
