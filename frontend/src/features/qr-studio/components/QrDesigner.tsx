import { useEffect, useState, type CSSProperties } from "react";
import { useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Settings2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CustomizationPanel } from "./CustomizationPanel";
import { DownloadPanel, useGenerateQrAction } from "./DownloadPanel";
import { QrLivePreview } from "./QrLivePreview";

const colScroll =
  "min-h-0 overflow-x-hidden overflow-y-auto overscroll-contain [scrollbar-gutter:stable] [scrollbar-width:thin] [scrollbar-color:rgba(8,48,96,0.22)_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[#083060]/25";

export function QrDesigner() {
  const [searchParams] = useSearchParams();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { format, setFormat, busy, generate } = useGenerateQrAction();

  useEffect(() => {
    if (searchParams.get("tour") !== "1") return;
    const step = searchParams.get("step");
    if (step === "qr-customize") setMobileOpen(true);
  }, [searchParams]);

  return (
    <div
      className="qr-studio relative flex h-full min-h-0 flex-col overflow-hidden rounded-[22px] border border-[#083060]/08 bg-[#F7F8FA] dark:border-border dark:bg-background"
      style={
        {
          "--qr-primary": "#083060",
          "--qr-secondary": "#DEBB00",
        } as CSSProperties
      }
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,rgba(8,48,96,0.05),transparent_55%)]"
      />

      {/* Desktop: Content | Preview + Download */}
      <div className="relative hidden h-full min-h-0 lg:grid lg:grid-cols-[minmax(300px,360px)_minmax(0,1fr)]">
        <aside
          data-tour="qr-customize"
          className={`${colScroll} border-r border-[#083060]/06 px-5 py-5 dark:border-border/50`}
        >
          <CustomizationPanel />
        </aside>

        <div className={`${colScroll} flex flex-col px-8 py-6 xl:px-10`}>
          <div className="mb-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#083060]/55">
              Preview
            </p>
            <h2 className="mt-1 text-xl font-semibold tracking-tight text-[#083060]">Live QR</h2>
          </div>

          <div className="flex flex-1 flex-col items-center justify-center py-6">
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="w-full max-w-[340px]"
              data-tour="qr-preview"
            >
              <QrLivePreview />
            </motion.div>
          </div>

          <div className="mx-auto w-full max-w-sm pb-6">
            <DownloadPanel
              format={format}
              setFormat={setFormat}
              busy={busy}
              onGenerate={generate}
            />
          </div>
        </div>
      </div>

      {/* Mobile */}
      <div className={`relative h-full min-h-0 lg:hidden ${colScroll}`}>
        <div className="px-4 pb-4 pt-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#083060]/55">
                Preview
              </p>
              <h2 className="text-lg font-semibold text-[#083060]">Live QR</h2>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="rounded-full"
              onClick={() => setMobileOpen(true)}
            >
              <Settings2 className="mr-1.5 h-3.5 w-3.5" /> Customize
            </Button>
          </div>
          <div className="flex justify-center py-4" data-tour="qr-preview">
            <QrLivePreview />
          </div>
        </div>

        <div className="sticky bottom-3 z-20 mx-3 mb-3 flex gap-2 rounded-2xl bg-white/95 p-2.5 shadow-lg ring-1 ring-[#083060]/08 backdrop-blur-xl">
          <Button
            type="button"
            variant="outline"
            className="flex-1 rounded-xl"
            onClick={() => setMobileOpen(true)}
          >
            Customize
          </Button>
          <Button
            type="button"
            className="flex-[1.4] rounded-xl bg-[#083060] text-white hover:bg-[#0a3d7a]"
            disabled={busy}
            onClick={generate}
          >
            {busy ? "Preparing…" : "Generate"}
          </Button>
        </div>

        <div className="px-4 pb-10">
          <DownloadPanel
            format={format}
            setFormat={setFormat}
            busy={busy}
            onGenerate={generate}
          />
        </div>

        <AnimatePresence>
          {mobileOpen && (
            <>
              <motion.div
                className="fixed inset-0 z-40 bg-[#083060]/30 backdrop-blur-[2px]"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setMobileOpen(false)}
              />
              <motion.div
                className="fixed inset-x-0 bottom-0 z-50 flex max-h-[88vh] flex-col rounded-t-[28px] bg-[#F7F8FA] shadow-2xl"
                initial={{ y: "100%" }}
                animate={{ y: 0 }}
                exit={{ y: "100%" }}
                transition={{ type: "spring", damping: 30, stiffness: 340 }}
              >
                <div className="relative shrink-0 px-4 pb-2 pt-3">
                  <div className="mx-auto h-1 w-10 rounded-full bg-[#083060]/20" />
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="absolute right-3 top-2 h-8 w-8 rounded-full"
                    onClick={() => setMobileOpen(false)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
                <div className={`min-h-0 flex-1 px-4 pb-8 ${colScroll}`} data-tour="qr-customize">
                  <CustomizationPanel />
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
