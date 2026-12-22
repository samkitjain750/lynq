import { useState } from "react";
import { motion } from "framer-motion";
import { Download, Star } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/lib/api";
import type { QrAsset } from "@/lib/platform";
import { useAdminQueryScope } from "@/hooks/useAdminQueryScope";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { generateAndSaveQr } from "../lib/generate-and-save";
import { useQrStudioStore } from "../store";
import type { ExportFormat, Resolution } from "../types";
import { RESOLUTION_OPTIONS } from "../types";

const FORMATS: { id: ExportFormat; label: string }[] = [
  { id: "png", label: "PNG" },
  { id: "svg", label: "SVG" },
  { id: "pdf", label: "PDF" },
];

function qualityStars(error: string, hasLogo: boolean): { stars: number; label: string; hint: string } {
  const base = { L: 2, M: 3, Q: 4, H: 5 }[error] ?? 3;
  const stars = hasLogo ? Math.min(5, Math.max(3, base)) : base;
  if (stars >= 5) return { stars, label: "Excellent", hint: "Scans reliably" };
  if (stars >= 4) return { stars, label: "Very good", hint: "Scans well in most conditions" };
  if (stars >= 3) return { stars, label: "Good", hint: "Works for digital use" };
  return { stars, label: "Fair", hint: "Increase contrast or remove logo" };
}

/** Shared generate action for panel + mobile sticky CTA. */
export function useGenerateQrAction() {
  const qc = useQueryClient();
  const [format, setFormat] = useState<ExportFormat>("png");
  const [busy, setBusy] = useState(false);

  async function generate() {
    if (busy) return;
    setBusy(true);
    try {
      const state = useQrStudioStore.getState();
      const result = await generateAndSaveQr(state, format, state.resolution);
      if (result.saved) {
        await qc.invalidateQueries({ queryKey: ["qr-assets"] });
        toast.success("Saved to My QR codes and downloaded");
      } else {
        toast.success(`${format.toUpperCase()} downloaded`);
      }
    } catch (err) {
      const msg =
        (err as { response?: { data?: { error?: string } }; message?: string })?.response?.data
          ?.error ??
        (err as { message?: string })?.message ??
        "Generate failed";
      toast.error(typeof msg === "string" ? msg : "Generate failed");
    } finally {
      setBusy(false);
    }
  }

  return { format, setFormat, busy, generate };
}

export function DownloadPanel({
  format,
  setFormat,
  busy,
  onGenerate,
}: {
  format: ExportFormat;
  setFormat: (f: ExportFormat) => void;
  busy: boolean;
  onGenerate: () => void;
}) {
  const store = useQrStudioStore();
  const scope = useAdminQueryScope();
  const { stars, label, hint } = qualityStars(store.errorCorrection, Boolean(store.logoDataUrl));

  const { data: qrCodes = [] } = useQuery({
    queryKey: ["qr-assets", scope],
    queryFn: async () => (await api.get<{ qr_codes: QrAsset[] }>("/platform/qr")).data.qr_codes,
    enabled: store.isDynamic,
  });

  const top = qrCodes[0];

  return (
    <div className="flex flex-col gap-6 pb-8" data-tour="qr-download">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#083060]/55">
          Scan test
        </p>
        <div className="mt-3 flex items-center gap-1.5">
          {Array.from({ length: 5 }).map((_, i) => (
            <Star
              key={i}
              className={`h-3.5 w-3.5 ${
                i < stars ? "fill-[#DEBB00] text-[#DEBB00]" : "text-[#083060]/15"
              }`}
            />
          ))}
          <span className="ml-1.5 text-sm font-semibold text-[#083060]">{label}</span>
        </div>
        <p className="mt-1 text-[11px] text-[#083060]/50">{hint}</p>
      </div>

      {store.isDynamic ? (
        <div className="rounded-2xl bg-white p-3.5 ring-1 ring-[#083060]/08">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#083060]/45">
            Analytics
          </p>
          {top ? (
            <div className="mt-2 grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-[10px] text-[#083060]/45">Scan count</p>
                <p className="font-semibold text-[#083060]">{top.scan_count}</p>
              </div>
              <div>
                <p className="text-[10px] text-[#083060]/45">Label</p>
                <p className="truncate font-medium text-[#083060]">{top.label ?? "Untitled"}</p>
              </div>
              <div className="col-span-2 text-[11px] leading-relaxed text-[#083060]/55">
                Generate saves a Dynamic QR to <span className="font-medium">My QR codes</span> with
                scan tracking.
              </div>
            </div>
          ) : (
            <p className="mt-2 text-[11px] leading-relaxed text-[#083060]/55">
              Generate saves this QR to <span className="font-medium">My QR codes</span> so scan count,
              last scan, country, and device appear here.
            </p>
          )}
        </div>
      ) : (
        <div className="rounded-2xl bg-white p-3.5 ring-1 ring-[#083060]/08">
          <p className="text-[11px] leading-relaxed text-[#083060]/55">
            Static mode downloads only. Turn on <span className="font-medium">Dynamic QR</span> to
            save to My QR codes and track scans.
          </p>
        </div>
      )}

      <div className="h-px bg-[#083060]/08" />

      <div>
        <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#083060]/55">
          Download
        </p>

        <Label className="mb-1.5 block text-xs text-[#083060]/50">Resolution</Label>
        <select
          className="mb-3 flex h-10 w-full rounded-xl border-0 bg-white px-3 text-sm text-[#083060] ring-1 ring-[#083060]/10"
          value={store.resolution}
          onChange={(e) => store.setResolution(Number(e.target.value) as Resolution)}
        >
          {RESOLUTION_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label} ({o.hint})
            </option>
          ))}
        </select>

        <Label className="mb-1.5 block text-xs text-[#083060]/50">Format</Label>
        <div className="grid grid-cols-3 gap-1.5">
          {FORMATS.map((f) => (
            <motion.button
              key={f.id}
              type="button"
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => setFormat(f.id)}
              className={
                format === f.id
                  ? "rounded-xl bg-[#083060] py-2.5 text-[11px] font-semibold tracking-wide text-white"
                  : "rounded-xl bg-white py-2.5 text-[11px] font-semibold tracking-wide text-[#083060] ring-1 ring-[#083060]/08 hover:ring-[#083060]/25"
              }
            >
              {f.label}
            </motion.button>
          ))}
        </div>

        <Button
          className="mt-4 h-12 w-full rounded-2xl bg-[#083060] text-[13px] font-semibold text-white shadow-[0_8px_24px_rgba(8,48,96,0.28)] hover:bg-[#0a3d7a]"
          disabled={busy}
          onClick={onGenerate}
        >
          <Download className="mr-2 h-4 w-4" />
          {busy
            ? "Preparing…"
            : store.isDynamic
              ? "Generate & save QR"
              : "Download QR Code"}
        </Button>
      </div>
    </div>
  );
}
