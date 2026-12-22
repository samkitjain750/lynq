import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { QrCode } from "lucide-react";
import { qrScanUrl } from "@/lib/platform";
import {
  designToStudioState,
  parseDesignSnapshot,
} from "@/features/qr-studio/lib/design-snapshot";
import { renderQrPngDataUrl } from "@/features/qr-studio/lib/export";

export type ShowcaseQrPayload = {
  id: string;
  design_json: string;
  /** Text above the QR — e.g. Contact card, WhatsApp. */
  caption?: string | null;
};

type Props = {
  profileUrl: string;
  /** Designed QR selected for this profile (from public API). */
  showcaseQr?: ShowcaseQrPayload | null;
};

const DISPLAY_PX = 128;
const RENDER_PX = 384;
const DEFAULT_CAPTION = "View on mobile";

export function ProfileDesktopQr({ profileUrl, showcaseQr }: Props) {
  const [pngDataUrl, setPngDataUrl] = useState<string | null>(null);
  const [bgColor, setBgColor] = useState("#ffffff");
  const caption = showcaseQr?.caption?.trim() || DEFAULT_CAPTION;

  useEffect(() => {
    let cancelled = false;
    setPngDataUrl(null);

    const run = async () => {
      try {
        if (showcaseQr?.design_json) {
          const design = parseDesignSnapshot(showcaseQr.design_json);
          if (!design) throw new Error("Invalid design");
          if (!cancelled) {
            setBgColor(design.bgTransparent ? "#ffffff" : design.bgColor);
          }
          const state = {
            ...designToStudioState(design),
            margin: Math.min(design.margin, 2),
          };
          const dataUrl = await renderQrPngDataUrl(
            state,
            RENDER_PX,
            qrScanUrl(showcaseQr.id),
          );
          if (!cancelled) setPngDataUrl(dataUrl);
          return;
        }

        if (!cancelled) setBgColor("#ffffff");
        const dataUrl = await QRCode.toDataURL(profileUrl, { width: RENDER_PX, margin: 1 });
        if (!cancelled) setPngDataUrl(dataUrl);
      } catch {
        try {
          const fallback = await QRCode.toDataURL(profileUrl, { width: RENDER_PX, margin: 1 });
          if (!cancelled) {
            setBgColor("#ffffff");
            setPngDataUrl(fallback);
          }
        } catch {
          if (!cancelled) setPngDataUrl(null);
        }
      }
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, [profileUrl, showcaseQr?.id, showcaseQr?.design_json]);

  return (
    <div
      className="pointer-events-none fixed bottom-8 right-8 z-30 hidden flex-col items-center gap-2 lg:flex"
      aria-hidden
    >
      <p className="max-w-[140px] text-center text-xs font-medium text-white/60">{caption}</p>
      <div
        className="pointer-events-auto overflow-hidden rounded-xl shadow-xl"
        style={{ backgroundColor: bgColor, padding: showcaseQr ? 0 : 10 }}
      >
        {pngDataUrl ? (
          <img
            src={pngDataUrl}
            alt=""
            width={DISPLAY_PX}
            height={DISPLAY_PX}
            className="block"
            style={{ width: DISPLAY_PX, height: DISPLAY_PX }}
          />
        ) : (
          <div
            className="flex items-center justify-center"
            style={{ width: DISPLAY_PX, height: DISPLAY_PX }}
          >
            <QrCode className="h-8 w-8 animate-pulse text-neutral-400" />
          </div>
        )}
      </div>
    </div>
  );
}
