import { useEffect, useRef, useState } from "react";
import QRCodeStyling from "qr-code-styling";
import { buildQrOptions } from "../lib/build-options";
import { polishQrSvg } from "../lib/polish-svg";
import { useQrStudioStore } from "../store";
import type { QrStudioState } from "../types";

const PREVIEW_SIZE = 320;

function qrFingerprint(s: QrStudioState): string {
  return JSON.stringify({
    contentType: s.contentType,
    fields: s.fields,
    fgMode: s.fgMode,
    fgColor: s.fgColor,
    fgColor2: s.fgColor2,
    bgColor: s.bgColor,
    bgTransparent: s.bgTransparent,
    bodyStyle: s.bodyStyle,
    eyeFrame: s.eyeFrame,
    eyeBall: s.eyeBall,
    logoDataUrl: s.logoDataUrl,
    logoSize: s.logoSize,
    logoMargin: s.logoMargin,
    logoShape: s.logoShape,
    logoHideBackgroundDots: s.logoHideBackgroundDots,
    errorCorrection: s.errorCorrection,
    margin: s.margin,
  });
}

export function QrLivePreview({ className }: { className?: string }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const qrRef = useRef<QRCodeStyling | null>(null);
  const lastFpRef = useRef<string>("");
  const [ready, setReady] = useState(false);

  const fingerprint = useQrStudioStore(qrFingerprint);
  const bgTransparent = useQrStudioStore((s) => s.bgTransparent);
  const bgColor = useQrStudioStore((s) => s.bgColor);

  const [debouncedFp, setDebouncedFp] = useState(fingerprint);
  useEffect(() => {
    if (fingerprint === debouncedFp) return;
    const id = window.setTimeout(() => setDebouncedFp(fingerprint), 120);
    return () => window.clearTimeout(id);
  }, [fingerprint, debouncedFp]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    if (debouncedFp === lastFpRef.current && qrRef.current) return;

    let cancelled = false;

    const run = async () => {
      const options = buildQrOptions(useQrStudioStore.getState(), PREVIEW_SIZE, "svg");
      host.innerHTML = "";
      const qr = new QRCodeStyling(options);
      qrRef.current = qr;
      qr.append(host);
      await (qr as unknown as { _svgDrawingPromise?: Promise<void> })._svgDrawingPromise;
      if (cancelled) return;

      const svg = host.querySelector("svg");
      if (svg) {
        svg.setAttribute("width", String(PREVIEW_SIZE));
        svg.setAttribute("height", String(PREVIEW_SIZE));
        svg.style.display = "block";
        svg.style.width = "100%";
        svg.style.height = "100%";
        polishQrSvg(svg, useQrStudioStore.getState());
      }

      lastFpRef.current = debouncedFp;
      setReady(true);
    };

    void run();

    return () => {
      cancelled = true;
    };
  }, [debouncedFp]);

  useEffect(() => {
    return () => {
      if (hostRef.current) hostRef.current.innerHTML = "";
      qrRef.current = null;
      lastFpRef.current = "";
    };
  }, []);

  return (
    <div className={className}>
      <div className="mx-auto flex flex-col items-center rounded-[24px] bg-white p-5 shadow-[0_24px_60px_rgba(8,48,96,0.08)] ring-1 ring-[#083060]/06">
        <div
          className="relative overflow-hidden rounded-2xl"
          style={{
            width: "min(100%, 320px)",
            aspectRatio: "1",
            maxWidth: PREVIEW_SIZE,
            backgroundColor: bgTransparent ? undefined : bgColor,
            backgroundImage: bgTransparent
              ? "linear-gradient(45deg,#e8eaed 25%,transparent 25%),linear-gradient(-45deg,#e8eaed 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#e8eaed 75%),linear-gradient(-45deg,transparent 75%,#e8eaed 75%)"
              : undefined,
            backgroundSize: bgTransparent ? "16px 16px" : undefined,
            backgroundPosition: bgTransparent
              ? "0 0,0 8px,8px -8px,-8px 0"
              : undefined,
          }}
        >
          {!ready && <div className="absolute inset-0 animate-pulse bg-[#083060]/[0.04]" />}
          <div ref={hostRef} className="h-full w-full [&_svg]:h-full [&_svg]:w-full" />
        </div>
      </div>
    </div>
  );
}
