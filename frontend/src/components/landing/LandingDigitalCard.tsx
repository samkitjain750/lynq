import { Link } from "react-router-dom";
import { ArrowDown, ArrowRight, Check, Nfc, QrCode, ScanLine } from "lucide-react";
import { motion } from "framer-motion";
import { PremiumDeviceMockup } from "@/components/templates/PremiumDeviceMockup";
import { previewForTemplateId } from "@/lib/identity-page-data";
import { registerUrlForTemplate } from "@/lib/page-templates";
import { DIGITAL_CARD_FEATURES } from "@/lib/landing-data";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const FLOW_STEPS = ["Printed Card", "Scan QR / Tap NFC", "LYNQ Profile", "Lead Captured"] as const;

export function LandingDigitalCard() {
  return (
    <section className="relative overflow-hidden border-y border-border bg-background py-16 sm:py-20 lg:py-28">
      <div className="pointer-events-none absolute inset-0 lynq-hero-glow opacity-60" aria-hidden />

      <div className="container relative mx-auto px-4">
        <div className="mx-auto max-w-2xl text-center lg:max-w-none lg:text-left">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">House of Print</p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl lg:text-[2.75rem] lg:leading-tight">
            Your business card is now digital
          </h2>
          <p className="mt-3 text-base text-muted-foreground sm:text-lg lg:max-w-md">
            Print once. Update forever.
          </p>
        </div>

        <div className="mt-12 grid items-center gap-12 lg:mt-16 lg:grid-cols-2 lg:gap-16">
          {/* Visual stack */}
          <div className="relative flex min-h-[380px] items-center justify-center sm:min-h-[440px] lg:min-h-[520px]">
            <motion.div
              className="absolute -left-1 top-8 z-20 hidden sm:block lg:left-4"
              initial={{ opacity: 0, x: -12 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
            >
              <div className="w-56 rounded-2xl border border-border bg-gradient-to-br from-slate-900 to-slate-800 p-6 shadow-2xl">
                <div className="flex items-start justify-between">
                  <span className="text-[10px] font-bold tracking-widest text-slate-400">LYNQ</span>
                  <Nfc className="h-5 w-5 text-[#3BA8FF]" />
                </div>
                <p className="mt-10 text-xl font-bold text-white">Rahul Sharma</p>
                <p className="mt-1 text-sm text-slate-400">Product Director</p>
                <p className="mt-8 flex items-center gap-1.5 text-xs text-slate-500">
                  <ScanLine className="h-4 w-4" /> Tap to connect
                </p>
              </div>
            </motion.div>

            <PremiumDeviceMockup
              config={previewForTemplateId("business-card")}
              templateId="business-card"
              size="showcase"
              className="relative z-10"
            />

            <motion.div
              className="absolute -right-1 bottom-12 z-20 hidden sm:block lg:right-4"
              initial={{ opacity: 0, x: 12 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.1 }}
            >
              <div className="flex h-52 w-40 flex-col items-center justify-between rounded-xl border-2 border-dashed border-slate-200 bg-white p-5 shadow-xl">
                <p className="text-center text-sm font-bold text-slate-900">Rahul Sharma</p>
                <QrCode className="h-24 w-24 text-slate-900" strokeWidth={1} />
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Scan</p>
              </div>
            </motion.div>
          </div>

          {/* Copy + flow */}
          <div>
            <h3 className="text-2xl font-bold tracking-tight sm:text-3xl">
              One tap. <span className="lynq-gradient-text">Instant connection.</span>
            </h3>

            <ul className="mt-8 grid gap-3 sm:grid-cols-2">
              {DIGITAL_CARD_FEATURES.map((feature) => (
                <li key={feature} className="flex items-center gap-2.5 text-sm font-medium text-foreground/90">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10">
                    <Check className="h-3 w-3 text-primary" strokeWidth={3} />
                  </span>
                  {feature}
                </li>
              ))}
            </ul>

            <div className="mt-10 rounded-2xl border border-border bg-muted/40 p-5 sm:p-6">
              <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                How it works
              </p>
              <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
                {FLOW_STEPS.map((step, i) => (
                  <div key={step} className="flex items-center gap-2 sm:gap-3">
                    <span
                      className={cn(
                        "rounded-full px-3 py-1.5 text-xs font-semibold sm:text-sm",
                        i === FLOW_STEPS.length - 1
                          ? "lynq-gradient-bg text-white"
                          : "bg-card text-foreground shadow-sm ring-1 ring-border",
                      )}
                    >
                      {step}
                    </span>
                    {i < FLOW_STEPS.length - 1 && (
                      <ArrowDown className="h-4 w-4 shrink-0 text-muted-foreground sm:hidden" />
                    )}
                    {i < FLOW_STEPS.length - 1 && (
                      <ArrowRight className="hidden h-4 w-4 shrink-0 text-muted-foreground sm:block" />
                    )}
                  </div>
                ))}
              </div>
            </div>

            <Button asChild size="lg" variant="brand" className="mt-8 h-12 rounded-full px-8">
              <Link to={registerUrlForTemplate("business-card")}>
                Create Digital Business Card
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
