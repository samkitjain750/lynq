import { useEffect, useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { PremiumDeviceMockup } from "@/components/templates/PremiumDeviceMockup";
import { HERO_DEVICE_IDS, previewForTemplateId } from "@/lib/identity-page-data";
import { PAGE_TEMPLATES } from "@/lib/page-templates";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { IP } from "@/lib/identity-page-tokens";
import type { IdentityPreviewConfig } from "@/lib/identity-gallery";

type PositionKey = "front" | "left" | "right";

type CardPosition = {
  x: number;
  y: number;
  scale: number;
  opacity: number;
  zIndex: number;
  rotate: number;
};

const POSITIONS_DESKTOP: Record<PositionKey, CardPosition> = {
  front: { x: 0, y: 0, scale: 1, opacity: 1, zIndex: 30, rotate: 0 },
  left: { x: -168, y: 28, scale: 0.76, opacity: 0.55, zIndex: 10, rotate: -11 },
  right: { x: 168, y: 28, scale: 0.76, opacity: 0.55, zIndex: 15, rotate: 11 },
};

const POSITIONS_MOBILE: Record<PositionKey, CardPosition> = {
  front: { x: 0, y: 0, scale: 0.88, opacity: 1, zIndex: 30, rotate: 0 },
  left: { x: -60, y: 20, scale: 0.66, opacity: 0.45, zIndex: 10, rotate: -8 },
  right: { x: 60, y: 20, scale: 0.66, opacity: 0.45, zIndex: 15, rotate: 8 },
};

const INITIAL_ORDER: PositionKey[] = ["front", "left", "right"];
const ROTATE_MS = 3800;

const CAROUSEL_TRANSITION = { duration: 1, ease: "easeInOut" as const };
const DETAIL_TRANSITION = { duration: 0.55, ease: "easeInOut" as const };

const DEVICES = HERO_DEVICE_IDS.map((id) => ({
  id,
  name: PAGE_TEMPLATES.find((t) => t.id === id)?.name ?? id,
  config: previewForTemplateId(id),
}));

function rotateOrder(prev: PositionKey[]): PositionKey[] {
  return [prev[1], prev[2], prev[0]];
}

function ShowcasePhone({
  name,
  templateId,
  config,
  positionKey,
  positions,
}: {
  name: string;
  templateId: string;
  config: IdentityPreviewConfig;
  positionKey: PositionKey;
  positions: Record<PositionKey, CardPosition>;
}) {
  const position = positions[positionKey];
  const isFront = positionKey === "front";

  return (
    <motion.div
      className="absolute left-1/2 top-[calc(50%+1rem)] w-[min(72vw,272px)] -translate-x-1/2 -translate-y-1/2 will-change-transform sm:top-1/2"
      animate={{
        x: position.x,
        y: position.y,
        scale: position.scale,
        opacity: position.opacity,
        rotate: position.rotate,
      }}
      transition={CAROUSEL_TRANSITION}
      style={{ zIndex: position.zIndex }}
    >
      <div className="relative">
        <motion.div
          className="pointer-events-none absolute -inset-10 rounded-[3rem] bg-gradient-to-br from-[#6D4AFF]/30 via-[#6D4AFF]/15 to-[#3BA8FF]/10 blur-2xl"
          animate={{
            opacity: isFront ? 0.9 : 0.12,
            scale: isFront ? 1.05 : 0.92,
          }}
          transition={DETAIL_TRANSITION}
          aria-hidden
        />

        <motion.div
          animate={{
            filter: isFront
              ? "drop-shadow(0 28px 48px rgba(15, 23, 42, 0.22))"
              : "drop-shadow(0 12px 24px rgba(15, 23, 42, 0.12))",
          }}
          transition={DETAIL_TRANSITION}
          className="relative"
        >
          <motion.div
            className="mb-2 text-center"
            animate={{ opacity: isFront ? 1 : 0, y: isFront ? 0 : -4 }}
            transition={DETAIL_TRANSITION}
          >
            <span
              className="inline-flex rounded-full bg-white px-4 py-1.5 text-xs font-semibold shadow-sm ring-1 ring-slate-200"
              style={{ color: IP.heading }}
            >
              {name}
            </span>
          </motion.div>

          <PremiumDeviceMockup config={config} templateId={templateId} size="hero" glow={false} />

          <div className="identity-hero-reflection" aria-hidden />
        </motion.div>

        {!isFront && (
          <motion.div
            className="pointer-events-none absolute inset-0 rounded-[2.5rem] bg-white/25"
            initial={false}
            animate={{ opacity: 0.35 }}
            aria-hidden
          />
        )}
      </div>
    </motion.div>
  );
}

export function IdentityHeroShowcase() {
  const [order, setOrder] = useState<PositionKey[]>(INITIAL_ORDER);
  const reduceMotion = useReducedMotion();
  const isMobile = useMediaQuery("(max-width: 640px)");
  const positions = isMobile ? POSITIONS_MOBILE : POSITIONS_DESKTOP;

  useEffect(() => {
    if (reduceMotion) return;
    const timer = window.setInterval(() => setOrder(rotateOrder), ROTATE_MS);
    return () => window.clearInterval(timer);
  }, [reduceMotion]);

  const sorted = useMemo(
    () =>
      DEVICES.map((device, index) => ({
        device,
        positionKey: order[index],
        zIndex: positions[order[index]].zIndex,
      })).sort((a, b) => a.zIndex - b.zIndex),
    [order, positions],
  );

  return (
    <div className="relative mx-auto w-full max-w-xl select-none pt-6 sm:pt-4 lg:max-w-none lg:pt-0">
      <div
        className="relative mx-auto flex w-full items-center justify-center overflow-visible"
        style={{ height: isMobile ? "min(104vw, 500px)" : "min(42vw, 500px)" }}
      >
        <div
          className="pointer-events-none absolute h-56 w-56 rounded-full bg-[#6D4AFF]/10 blur-[100px]"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute h-40 w-40 rounded-full bg-[#3BA8FF]/10 blur-[80px]"
          aria-hidden
        />

        <motion.svg
          viewBox="0 0 320 200"
          className="pointer-events-none absolute inset-x-0 top-[48%] h-[120px] w-full -translate-y-1/2 opacity-20"
          aria-hidden
        >
          <motion.g
            animate={reduceMotion ? undefined : { rotate: 360 }}
            transition={{ duration: 56, repeat: Infinity, ease: "linear" }}
            style={{ transformOrigin: "160px 100px" }}
          >
            <ellipse
              cx="160"
              cy="100"
              rx="118"
              ry="48"
              fill="none"
              stroke="url(#lynq-hero-orbit)"
              strokeWidth="1"
              strokeDasharray="6 10"
            />
          </motion.g>
          <defs>
            <linearGradient id="lynq-hero-orbit" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#6D4AFF" stopOpacity="0.5" />
              <stop offset="100%" stopColor="#3BA8FF" stopOpacity="0.2" />
            </linearGradient>
          </defs>
        </motion.svg>

        <div
          className="pointer-events-none absolute inset-x-[10%] bottom-2 h-14 rounded-[100%] bg-gradient-to-t from-slate-900/10 via-[#6D4AFF]/5 to-transparent blur-lg"
          aria-hidden
        />

        <div className="relative h-full w-full overflow-visible">
          {sorted.map(({ device, positionKey }) => (
            <ShowcasePhone
              key={device.id}
              name={device.name}
              templateId={device.id}
              config={device.config}
              positionKey={positionKey}
              positions={positions}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
