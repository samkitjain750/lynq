import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "lynq-preview-panel-width";

type Props = {
  children: ReactNode;
  defaultWidth?: number;
  minWidth?: number;
  maxWidth?: number;
  /** Tailwind breakpoint prefix for visibility — matches page layout */
  visibleFrom?: "lg" | "xl";
  className?: string;
  innerClassName?: string;
};

function readStoredWidth(defaultWidth: number, min: number, max: number) {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultWidth;
    const n = Number.parseInt(raw, 10);
    if (Number.isNaN(n)) return defaultWidth;
    return Math.min(max, Math.max(min, n));
  } catch {
    return defaultWidth;
  }
}

export function ResizablePreviewAside({
  children,
  defaultWidth = 360,
  minWidth = 280,
  maxWidth = 560,
  visibleFrom = "lg",
  className,
  innerClassName,
}: Props) {
  const [width, setWidth] = useState(() => readStoredWidth(defaultWidth, minWidth, maxWidth));
  const widthRef = useRef(width);
  widthRef.current = width;

  const onResizeStart = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      e.preventDefault();
      const startX = e.clientX;
      const startWidth = widthRef.current;

      const onMove = (ev: PointerEvent) => {
        const next = Math.min(maxWidth, Math.max(minWidth, startWidth + (startX - ev.clientX)));
        widthRef.current = next;
        setWidth(next);
      };

      const onUp = () => {
        document.removeEventListener("pointermove", onMove);
        document.removeEventListener("pointerup", onUp);
        document.body.style.cursor = "";
        document.body.style.userSelect = "";
        try {
          localStorage.setItem(STORAGE_KEY, String(widthRef.current));
        } catch {
          /* ignore */
        }
      };

      document.body.style.cursor = "col-resize";
      document.body.style.userSelect = "none";
      document.addEventListener("pointermove", onMove);
      document.addEventListener("pointerup", onUp);
    },
    [minWidth, maxWidth],
  );

  useEffect(() => {
    const onMax = () => {
      setWidth((w) => {
        const capped = Math.min(maxWidth, Math.max(minWidth, Math.min(w, Math.floor(window.innerWidth * 0.55))));
        widthRef.current = capped;
        return capped;
      });
    };
    window.addEventListener("resize", onMax);
    return () => window.removeEventListener("resize", onMax);
  }, [minWidth, maxWidth]);

  const hiddenClass = visibleFrom === "xl" ? "hidden xl:flex" : "hidden lg:flex";

  return (
    <aside
      data-tour="preview"
      className={cn(
        hiddenClass,
        "relative h-full min-h-0 shrink-0 flex-col border-l bg-muted/20",
        className,
      )}
      style={{ width }}
    >
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize preview panel"
        title="Drag to resize preview"
        onPointerDown={onResizeStart}
        className="absolute left-0 top-0 z-10 h-full w-2 -translate-x-1/2 cursor-col-resize touch-none before:absolute before:inset-y-0 before:left-1/2 before:w-px before:-translate-x-1/2 before:bg-border hover:before:bg-brand/50 active:before:bg-brand"
      />
      <div className={cn("flex h-full min-h-0 flex-col overflow-y-auto overscroll-contain p-4 lg:p-6", innerClassName)}>
        {children}
      </div>
    </aside>
  );
}
