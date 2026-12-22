import { MarketingLayout } from "@/layouts/MarketingLayout";
import { MarketingHero } from "@/components/MarketingHero";
import { PricingPlanCard } from "@/components/PricingPlanCard";
import { Check, X } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import {
  PRICING_COMPARE,
  PRICING_FAQ,
  PRICING_HEADING,
  PRICING_PLANS,
  PRICING_SUBHEADING,
} from "@/lib/pricing";

export default function PricingPage() {
  return (
    <MarketingLayout>
      <MarketingHero
        label="Pricing"
        title={PRICING_HEADING}
        description={PRICING_SUBHEADING}
      />

      <div className="container mx-auto px-4 py-12 sm:py-16">
        <div className="mx-auto grid max-w-6xl gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-4">
          {PRICING_PLANS.map((plan) => (
            <PricingPlanCard key={plan.id} plan={plan} variant="full" />
          ))}
        </div>

        <div className="mx-auto mt-12 max-w-4xl sm:mt-20">
          <h2 className="text-center text-xl font-bold text-foreground sm:text-2xl">Compare plans</h2>
          <p className="mt-2 text-center text-sm text-muted-foreground">
            Business and Enterprise include everything in Pro, plus team and custom features.
          </p>
          <div className="lynq-glass mt-6 overflow-x-auto rounded-xl border border-border">
            <table className="w-full min-w-[320px] text-sm">
              <thead className="bg-muted/60">
                <tr>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground sm:px-6">Feature</th>
                  <th className="px-4 py-3 text-center font-medium text-muted-foreground sm:px-6">Free</th>
                  <th className="px-4 py-3 text-center font-medium text-muted-foreground sm:px-6">Pro</th>
                </tr>
              </thead>
              <tbody>
                {PRICING_COMPARE.map((row) => (
                  <tr key={row.feature} className="border-t border-border">
                    <td className="px-4 py-3 text-muted-foreground sm:px-6">{row.feature}</td>
                    <td className="px-4 py-3 text-center sm:px-6">
                      {row.free ? (
                        <Check className="mx-auto h-4 w-4 text-primary" />
                      ) : (
                        <X className="mx-auto h-4 w-4 text-muted-foreground" />
                      )}
                    </td>
                    <td className="px-4 py-3 text-center sm:px-6">
                      {row.pro ? (
                        <Check className="mx-auto h-4 w-4 text-primary" />
                      ) : (
                        <X className="mx-auto h-4 w-4 text-muted-foreground" />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="mx-auto mt-20 max-w-2xl">
          <h2 className="text-center text-2xl font-bold text-foreground">FAQ</h2>
          <Accordion type="single" collapsible className="mt-6">
            {PRICING_FAQ.map((f) => (
              <AccordionItem key={f.q} value={f.q} className="border-border">
                <AccordionTrigger className="text-foreground hover:text-primary">{f.q}</AccordionTrigger>
                <AccordionContent className="text-muted-foreground">{f.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </div>
    </MarketingLayout>
  );
}
