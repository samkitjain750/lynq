import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { LANDING_FAQ } from "@/lib/landing-data";
import { LandingSectionHeader } from "@/components/landing/LandingSectionHeader";

export function LandingFaq() {
  return (
    <section className="py-16 sm:py-20 lg:py-24">
      <div className="container mx-auto max-w-3xl px-4">
        <LandingSectionHeader title="Frequently Asked Questions" subtitle="" className="mb-10" />

        <Accordion type="single" collapsible className="w-full">
          {LANDING_FAQ.map((item, i) => (
            <AccordionItem key={item.q} value={`faq-${i}`} className="border-border">
              <AccordionTrigger className="py-5 text-left text-base font-medium hover:no-underline sm:text-[17px]">
                {item.q}
              </AccordionTrigger>
              <AccordionContent className="text-base leading-relaxed text-muted-foreground">
                {item.a}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}
