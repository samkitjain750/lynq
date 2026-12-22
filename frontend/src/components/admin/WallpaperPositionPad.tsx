import { useCallback, useRef } from "react";
import { cn } from "@/lib/utils";
import { resolveMediaUrl } from "@/lib/api";
import {
  formatBackgroundPosition,
  normalizeBackgroundPosition,
  parseBackgroundPosition,
} from "@/lib/theme-background";

type Props = {
  imageUrl: string;
  position: string | null | undefined;
  onChange: (position: string) => void;
  className?: string;
};

/** Drag on the preview to choose which part of a large wallpaper is centered on the page. */
export function WallpaperPositionPad({ imageUrl, position, onChange, className }: Props) {
  const padRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const { x, y } = parseBackgroundPosition(position);
  const cssPos = normalizeBackgroundPosition(position);
  const src = resolveMediaUrl(imageUrl);

  const setFromPointer = useCallback(
    (clientX: number, clientY: number) => {
      const el = padRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nextX = Math.min(100, Math.max(0, ((clientX - rect.left) / rect.width) * 100));
      const nextY = Math.min(100, Math.max(0, ((clientY - rect.top) / rect.height) * 100));
      onChange(formatBackgroundPosition(nextX, nextY));
    },
    [onChange],
  );

  return (
    <div className={cn("space-y-2", className)}>
      <p className="text-xs font-medium text-muted-foreground">Position on profile</p>
      <p className="text-xs text-muted-foreground">
        Drag the preview to choose which part of the image shows on mobile.
      </p>
      <div
        ref={padRef}
        role="slider"
        aria-label="Wallpaper position"
        aria-valuetext={`${Math.round(x)}% ${Math.round(y)}%`}
        tabIndex={0}
        className="relative mx-auto h-64 w-[min(100%,12rem)] cursor-grab touch-none overflow-hidden rounded-[1.5rem] border-4 border-foreground/80 shadow-md active:cursor-grabbing"
        style={{
          backgroundImage: src ? `url(${src})` : undefined,
          backgroundSize: "cover",
          backgroundPosition: cssPos,
          backgroundColor: "#e7e5e4",
        }}
        onPointerDown={(e) => {
          dragging.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          setFromPointer(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (!dragging.current) return;
          setFromPointer(e.clientX, e.clientY);
        }}
        onPointerUp={() => {
          dragging.current = false;
        }}
        onPointerCancel={() => {
          dragging.current = false;
        }}
        onKeyDown={(e) => {
          const step = e.shiftKey ? 10 : 5;
          let nx = x;
          let ny = y;
          if (e.key === "ArrowLeft") nx = Math.max(0, x - step);
          else if (e.key === "ArrowRight") nx = Math.min(100, x + step);
          else if (e.key === "ArrowUp") ny = Math.max(0, y - step);
          else if (e.key === "ArrowDown") ny = Math.min(100, y + step);
          else return;
          e.preventDefault();
          onChange(formatBackgroundPosition(nx, ny));
        }}
      >
        <div
          className="pointer-events-none absolute h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-brand shadow-md ring-1 ring-black/20"
          style={{ left: `${x}%`, top: `${y}%` }}
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/50 to-transparent px-2 py-2 text-center text-[10px] font-medium text-white">
          Drag to position
        </div>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {(
          [
            { label: "Top", pos: "50% 0%" },
            { label: "Center", pos: "50% 50%" },
            { label: "Bottom", pos: "50% 100%" },
          ] as const
        ).map((preset) => (
          <button
            key={preset.pos}
            type="button"
            onClick={() => onChange(preset.pos)}
            className={cn(
              "rounded-full border px-2.5 py-1 text-[11px] font-medium transition",
              cssPos === preset.pos
                ? "border-foreground bg-foreground text-background"
                : "border-border text-muted-foreground hover:border-foreground/40",
            )}
          >
            {preset.label}
          </button>
        ))}
      </div>
    </div>
  );
}
