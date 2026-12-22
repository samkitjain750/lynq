import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, Check, Nfc, QrCode, ScanLine } from "lucide-react";
import { PremiumDeviceMockup } from "@/components/templates/PremiumDeviceMockup";
import { previewForTemplateId } from "@/lib/identity-page-data";
import { registerUrlForTemplate } from "@/lib/page-templates";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { IP, IP_SPACE, IP_TYPE } from "@/lib/identity-page-tokens";

const NFC_FEATURES = ["NFC Tap", "QR Code", "Save Contact", "WhatsApp", "CRM Capture"];

export function NfcShowcaseSection() {
  return (
    <section className={cn("relative overflow-hidden bg-[#0B1020] text-white", IP_SPACE.section)}>
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-1/4 top-0 h-96 w-96 rounded-full bg-[#6D4AFF]/25 blur-[120px]" />
        <div className="absolute bottom-0 right-1/4 h-80 w-80 rounded-full bg-[#3BA8FF]/15 blur-[100px]" />
      </div>

      <div className="relative mx-auto max-w-[1400px] px-6 sm:px-8">
        <div className="grid items-center gap-16 lg:grid-cols-2 lg:gap-20">
          <div>
            <p className={IP_TYPE.eyebrow} style={{ color: "#3BA8FF" }}>
              HOUSE OF PRINT
            </p>
            <h2 className={cn("mt-4", IP_TYPE.section)} style={{ color: "#F8FAFC" }}>
              Built for digital business cards
            </h2>
            <p className={cn("mt-4 max-w-md", IP_TYPE.body)} style={{ color: "#94A3B8" }}>
              Tap or scan once. Share everything instantly.
            </p>
            <ul className="mt-10 space-y-4">
              {NFC_FEATURES.map((f) => (
                <li key={f} className={cn("flex items-center gap-3", IP_TYPE.feature)} style={{ color: "#E2E8F0" }}>
                  <Check className="h-5 w-5 shrink-0 text-[#3BA8FF]" strokeWidth={2.5} />
                  {f}
                </li>
              ))}
            </ul>
            <Button asChild size="lg" className="mt-10 h-12 rounded-full bg-white px-8 text-base font-semibold text-[#0F172A] hover:bg-white/90">
              <Link to={registerUrlForTemplate("nfc-business-card")}>
                Get NFC card identity
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>

            <div className="relative flex min-h-[320px] items-center justify-center sm:min-h-[420px] lg:min-h-[560px]">
            <motion.div
              className="absolute -left-2 top-12 z-20 hidden lg:block"
            >
              <div className="w-60 rounded-2xl border border-white/10 bg-gradient-to-br from-slate-800 to-slate-900 p-6 shadow-2xl">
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

            <PremiumDeviceMockup config={previewForTemplateId("business-card")} templateId="business-card" size="showcase" />

            <motion.div
              className="absolute -right-2 bottom-16 z-20 hidden lg:block"
            >
              <div className="flex h-52 w-40 flex-col items-center justify-between rounded-xl border-2 border-dashed border-white/20 bg-white p-5 shadow-2xl">
                <p className="text-center text-sm font-bold text-slate-900">Rahul Sharma</p>
                <QrCode className="h-24 w-24 text-slate-900" strokeWidth={1} />
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Scan</p>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
