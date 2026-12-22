import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { motion } from "framer-motion";
import { PremiumDeviceMockup } from "@/components/templates/PremiumDeviceMockup";
import { previewForTemplateId } from "@/lib/identity-page-data";
import { Button } from "@/components/ui/button";

export function LandingFinalCta() {
  return (
    <section className="relative overflow-hidden bg-[#0B1020] py-16 text-white sm:py-20 lg:py-24">
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        <div className="absolute left-1/4 top-0 h-96 w-96 rounded-full bg-[#6D4AFF]/30 blur-[120px]" />
        <div className="absolute bottom-0 right-1/4 h-80 w-80 rounded-full bg-[#3BA8FF]/20 blur-[100px]" />
      </div>

      <div className="container relative mx-auto px-4">
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-8">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl lg:leading-tight">
              Ready to build your digital headquarters?
            </h2>
            <p className="mt-4 text-lg font-medium text-white/90">One profile. Unlimited possibilities.</p>
            <p className="mt-3 max-w-lg text-base leading-relaxed text-slate-400">
              Create a beautiful profile, digital business card, QR experience and lead-generation system in
              minutes.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Button
                asChild
                size="lg"
                className="h-12 rounded-full bg-white px-8 text-base font-semibold text-[#0F172A] hover:bg-white/90"
              >
                <Link to="/register">
                  Create Your LYNQ
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="h-12 rounded-full border-white/25 bg-transparent px-8 text-base text-white hover:bg-white/10 hover:text-white"
              >
                <Link to="/templates">View Templates</Link>
              </Button>
            </div>
            <p className="mt-4 text-sm text-slate-500">No credit card required</p>
          </motion.div>

          <motion.div
            className="relative flex w-full shrink-0 justify-center lg:justify-end"
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.55, delay: 0.1 }}
          >
            <div className="relative shrink-0">
              <div
                className="pointer-events-none absolute inset-0 scale-110 rounded-full opacity-50 blur-[80px]"
                style={{ background: "linear-gradient(135deg, #6D4AFF, #3BA8FF)" }}
                aria-hidden
              />
              <motion.div
                animate={{ y: [0, -10, 0] }}
                transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
              >
                <PremiumDeviceMockup
                  config={previewForTemplateId("creator-pro")}
                  templateId="creator-pro"
                  size="showcase"
                  glow={false}
                  className="relative z-10"
                />
              </motion.div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
