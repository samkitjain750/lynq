import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

type Option<T extends string> = { id: T; label: string };
type StyleKind = "body" | "eyeFrame" | "eyeBall";

export function StyleGrid<T extends string>({
  options,
  value,
  onChange,
  columns = 4,
  kind = "body",
}: {
  options: Option<T>[];
  value: T;
  onChange: (id: T) => void;
  columns?: 3 | 4 | 5;
  kind?: StyleKind;
}) {
  return (
    <div
      className={cn(
        "grid gap-1.5 pb-1",
        columns === 3 && "grid-cols-3",
        columns === 4 && "grid-cols-4",
        columns === 5 && "grid-cols-4 sm:grid-cols-5",
      )}
    >
      {options.map((opt) => {
        const selected = opt.id === value;
        return (
          <motion.button
            key={opt.id}
            type="button"
            title={opt.label}
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => onChange(opt.id)}
            className={cn(
              "flex min-h-[76px] min-w-0 flex-col items-center justify-center gap-1.5 rounded-[14px] px-0.5 py-2 text-center transition-all",
              selected
                ? "bg-white shadow-[0_2px_10px_rgba(8,48,96,0.1)] ring-2 ring-[#083060] dark:bg-card dark:ring-[#DEBB00]"
                : "bg-transparent hover:bg-white/70 dark:hover:bg-card/60",
            )}
          >
            <StyleThumb id={opt.id} kind={kind} active={selected} />
            <span
              className={cn(
                "w-full truncate px-0.5 text-center text-[9px] font-medium leading-none tracking-tight",
                selected ? "text-[#083060] dark:text-foreground" : "text-[#083060]/45",
              )}
            >
              {opt.label}
            </span>
          </motion.button>
        );
      })}
    </div>
  );
}

export function StyleThumb({
  id,
  kind,
  active,
  size = "sm",
}: {
  id: string;
  kind: StyleKind;
  active?: boolean;
  size?: "sm" | "lg";
}) {
  const color = active ? "#173E78" : "#94A3B8";
  const box = size === "lg" ? "h-14 w-14 rounded-[14px]" : "h-10 w-10 rounded-[10px]";
  const svg = size === "lg" ? "h-10 w-10" : "h-7 w-7";
  return (
    <div
      className={cn(
        "relative flex shrink-0 items-center justify-center bg-[#F1F3F6] dark:bg-muted/50",
        box,
      )}
    >
      <svg viewBox="0 0 40 40" className={svg} aria-hidden>
        {kind === "eyeFrame" ? (
          <EyeFrameGlyph id={id} color={color} />
        ) : kind === "eyeBall" ? (
          <EyeBallGlyph id={id} color={color} />
        ) : (
          <BodyGlyph id={id} color={color} />
        )}
      </svg>
    </div>
  );
}

/** Mini finder-frame icons — must match restyle-eyes shapes */
function EyeFrameGlyph({ id, color }: { id: string; color: string }) {
  if (id === "square") {
    return (
      <path d="M7 7h26v26H7zM12.5 12.5h15v15h-15z" fill={color} fillRule="evenodd" />
    );
  }
  if (id === "rounded") {
    return (
      <rect x="7" y="7" width="26" height="26" rx="5" fill="none" stroke={color} strokeWidth={3.2} />
    );
  }
  if (id === "soft" || id === "modern") {
    return (
      <rect
        x="7"
        y="7"
        width="26"
        height="26"
        rx={id === "modern" ? 13 : 9}
        fill="none"
        stroke={color}
        strokeWidth={3.2}
      />
    );
  }
  if (id === "circle") {
    return <circle cx="20" cy="20" r="13" fill="none" stroke={color} strokeWidth={3.2} />;
  }
  if (id === "diamond") {
    return (
      <path
        d="M20 5 L35 20 L20 35 L5 20 Z M20 12 L28 20 L20 28 L12 20 Z"
        fill={color}
        fillRule="evenodd"
      />
    );
  }
  if (id === "leaf") {
    // Hollow geometric leaf: TL+BR rounded, TR+BL sharp
    return (
      <path
        d="M14 7H33V26A7 7 0 0 1 26 33H7V14A7 7 0 0 1 14 7Z M16.5 13.5H27.5V24.5A4 4 0 0 1 23.5 28.5H12.5V17.5A4 4 0 0 1 16.5 13.5Z"
        fill={color}
        fillRule="evenodd"
      />
    );
  }
  if (id === "classy") {
    return (
      <path
        d="M12 7h16l5 5v16l-5 5H12l-5-5V12z M14 13h12l3 3v12l-3 3H14l-3-3V16z"
        fill={color}
        fillRule="evenodd"
      />
    );
  }
  return (
    <rect x="7" y="7" width="26" height="26" rx="6" fill="none" stroke={color} strokeWidth={3.2} />
  );
}

function EyeBallGlyph({ id, color }: { id: string; color: string }) {
  if (id === "dot") {
    return <circle cx="20" cy="20" r="8" fill={color} />;
  }
  if (id === "square") {
    return <rect x="12" y="12" width="16" height="16" fill={color} />;
  }
  if (id === "rounded") {
    return <rect x="12" y="12" width="16" height="16" rx="3.5" fill={color} />;
  }
  if (id === "soft") {
    return <rect x="12" y="12" width="16" height="16" rx="6" fill={color} />;
  }
  if (id === "diamond") {
    return <path d="M20 10 L30 20 L20 30 L10 20 Z" fill={color} />;
  }
  if (id === "leaf") {
    return (
      <path
        d="M16 12H28V24A4 4 0 0 1 24 28H12V16A4 4 0 0 1 16 12Z"
        fill={color}
      />
    );
  }
  if (id === "classy") {
    return (
      <path d="M15 12h10l3 3v10l-3 3H15l-3-3V15z" fill={color} />
    );
  }
  return <circle cx="20" cy="20" r="8" fill={color} />;
}

function BodyGlyph({ id, color }: { id: string; color: string }) {
  if (id === "dots") {
    return (
      <>
        {[10, 20, 30].flatMap((y) =>
          [10, 20, 30]
            .filter((x) => !(x === 20 && y === 20))
            .map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r={2.9} fill={color} />),
        )}
      </>
    );
  }

  if (id === "leaf") {
    // Opposite corners rounded (TL + BR) — matches live leaf modules
    const leaf = (x: number, y: number) => {
      const s = 8;
      const r = 3.8;
      return (
        <path
          key={`${x}-${y}`}
          d={`M${x + r} ${y}H${x + s}V${y + s - r}A${r} ${r} 0 0 1 ${x + s - r} ${y + s}H${x}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`}
          fill={color}
        />
      );
    };
    return (
      <>
        {[6, 16, 26].flatMap((y) =>
          [6, 16, 26].filter((x) => !(x === 16 && y === 16)).map((x) => leaf(x, y)),
        )}
      </>
    );
  }

  if (id === "diamond") {
    return (
      <>
        {[10, 20, 30].flatMap((y) =>
          [10, 20, 30]
            .filter((x) => !(x === 20 && y === 20))
            .map((x) => (
              <path
                key={`${x}-${y}`}
                d={`M${x} ${y - 3.5}L${x + 3.5} ${y}L${x} ${y + 3.5}L${x - 3.5} ${y}Z`}
                fill={color}
              />
            )),
        )}
      </>
    );
  }

  if (id === "classy") {
    return (
      <>
        <path d="M6 6h8v5a3 3 0 0 1-3 3H6V6z" fill={color} />
        <rect x="16" y="6" width="8" height="8" fill={color} />
        <path d="M26 6h8v8h-5a3 3 0 0 1-3-3V6z" fill={color} />
        <rect x="6" y="16" width="8" height="8" fill={color} />
        <rect x="26" y="16" width="8" height="8" fill={color} />
        <path d="M6 26h5a3 3 0 0 1 3 3v5H6v-8z" fill={color} />
        <rect x="16" y="26" width="8" height="8" fill={color} />
        <path d="M29 26h5v8h-8v-5a3 3 0 0 1 3-3z" fill={color} />
      </>
    );
  }

  if (id === "classy-rounded") {
    return (
      <>
        <path d="M10 6a4 4 0 0 0-4 4v4h4a4 4 0 0 0 4-4V6h-4z" fill={color} />
        <circle cx="20" cy="10" r="4" fill={color} />
        <path d="M30 6h-4v4a4 4 0 0 0 4 4h4v-4a4 4 0 0 0-4-4z" fill={color} />
        <circle cx="10" cy="20" r="4" fill={color} />
        <circle cx="30" cy="20" r="4" fill={color} />
        <path d="M6 30a4 4 0 0 0 4 4h4v-4a4 4 0 0 0-4-4H6v4z" fill={color} />
        <circle cx="20" cy="30" r="4" fill={color} />
        <path d="M30 26h-4a4 4 0 0 0-4 4v4h4a4 4 0 0 0 4-4v-4z" fill={color} />
      </>
    );
  }

  const rx = id === "square" ? 0 : id === "extra-rounded" ? 3.5 : 2;

  return (
    <>
      {[6, 16, 26].flatMap((y) =>
        [6, 16, 26]
          .filter((x) => !(x === 16 && y === 16))
          .map((x) => (
            <rect key={`${x}-${y}`} x={x} y={y} width="8" height="8" rx={rx} fill={color} />
          )),
      )}
    </>
  );
}
