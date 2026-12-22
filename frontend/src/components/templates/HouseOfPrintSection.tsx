import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, Nfc, QrCode, ScanLine } from "lucide-react";
import { HOUSE_OF_PRINT_TEMPLATES, galleryMetaFor } from "@/lib/identity-gallery";
import { registerUrlForTemplate } from "@/lib/page-templates";
import { IdentityPhonePreview } from "@/components/templates/IdentityPhonePreview";
import { Button } from "@/components/ui/button";

export function HouseOfPrintSection() {
  const nfc = HOUSE_OF_PRINT_TEMPLATES.find((t) => t.id === "nfc-business-card");
  const qr = HOUSE_OF_PRINT_TEMPLATES.find((t) => t.id === "qr-business-card");
  const phonePreview = nfc ? galleryMetaFor(nfc).preview : null;

  return (
    <section className="relative overflow-hidden border-t border-border bg-[#050816] py-24 text-white sm:py-32">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-1/4 top-0 h-96 w-96 rounded-full bg-[#4a6cff]/20 blur-[120px]" />
        <div className="absolute bottom-0 right-1/4 h-80 w-80 rounded-full bg-[#7a3cff]/15 blur-[100px]" />
      </div>

      <div className="relative mx-auto max-w-[1400px] px-6 sm:px-8">
        <motion.div
          className="mx-auto max-w-3xl text-center"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <p className="text-xs font-semibold uppercase tracking-wider text-[#3ccbff]">
            House of Print exclusive
          </p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
            Built for NFC &amp; QR business cards
          </h2>
          <p className="mt-5 text-lg text-slate-300">
            Tap or scan once. Share everything instantly — call, WhatsApp, email, website, and save contact.
          </p>
        </motion.div>

        <div className="mt-16 grid items-center gap-12 lg:grid-cols-[1fr_auto_1fr] lg:gap-8">
          <motion.div
            className="flex flex-col items-center"
            initial={{ opacity: 0, x: -24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
          >
            <div className="relative">
              <div className="h-44 w-72 rounded-2xl border border-white/10 bg-gradient-to-br from-slate-800 to-slate-900 p-6 shadow-2xl">
                <div className="flex h-full flex-col justify-between">
                  <div className="flex items-start justify-between">
                    <span className="text-xs font-semibold uppercase tracking-widest text-slate-400">
                      LYNQ
                    </span>
                    <Nfc className="h-6 w-6 text-[#3ccbff]" />
                  </div>
                  <div>
                    <p className="text-lg font-bold">Rahul Sharma</p>
                    <p className="text-sm text-slate-400">Product Director</p>
                  </div>
                  <div className="flex items-center gap-2 text-[10px] text-slate-500">
                    <ScanLine className="h-3.5 w-3.5" />
                    Tap to connect
                  </div>
                </div>
              </div>
              <div className="absolute -bottom-3 -right-3 rounded-full bg-[#3ccbff] px-3 py-1 text-[10px] font-bold uppercase text-[#050816]">
                NFC
              </div>
            </div>
            <p className="mt-6 text-center text-sm text-slate-400">Premium NFC business card</p>
          </motion.div>

          <motion.div
            className="flex justify-center"
            initial={{ opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
          >
            {phonePreview && (
              <div className="relative">
                <div className="absolute -inset-8 rounded-full bg-[#4a6cff]/20 blur-3xl" />
                <IdentityPhonePreview config={phonePreview} size="lg" />
              </div>
            )}
          </motion.div>

          <motion.div
            className="flex flex-col items-center"
            initial={{ opacity: 0, x: 24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
          >
            <div className="relative">
              <div className="flex h-52 w-40 flex-col items-center justify-between rounded-xl border-2 border-dashed border-white/20 bg-white p-4 shadow-2xl">
                <div className="mt-2 text-center">
                  <p className="text-sm font-bold text-slate-900">Rahul Sharma</p>
                  <p className="text-[10px] text-slate-500">ly-nq.it/alex</p>
                </div>
                <div className="flex h-24 w-24 items-center justify-center rounded-lg bg-slate-900">
                  <QrCode className="h-16 w-16 text-white" strokeWidth={1.25} />
                </div>
                <p className="text-[9px] font-medium uppercase tracking-wider text-slate-500">
                  Scan to connect
                </p>
              </div>
              <div className="absolute -bottom-3 -left-3 rounded-full bg-white px-3 py-1 text-[10px] font-bold uppercase text-slate-900">
                QR
              </div>
            </div>
            <p className="mt-6 text-center text-sm text-slate-400">Printed QR visiting card</p>
          </motion.div>
        </div>

        <motion.div
          className="mt-16 flex flex-wrap justify-center gap-4"
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          {nfc && (
            <Button asChild size="lg" className="rounded-full bg-white text-slate-900 hover:bg-white/90">
              <Link to={registerUrlForTemplate(nfc.id)}>
                NFC Business Card
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          )}
          {qr && (
            <Button
              asChild
              size="lg"
              variant="outline"
              className="rounded-full border-white/30 bg-transparent text-white hover:bg-white/10"
            >
              <Link to={registerUrlForTemplate(qr.id)}>
                QR Business Card
              </Link>
            </Button>
          )}
        </motion.div>
      </div>
    </section>
  );
}
