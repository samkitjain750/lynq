import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { SocialIcon } from "@/components/SocialIcon";
import { SOCIAL_PLATFORMS, getSocialPlatform } from "@/lib/social-platforms";
import { cn } from "@/lib/utils";

type Props = {
  value: string;
  onChange: (platformId: string) => void;
  className?: string;
};

export function PlatformSelect({ value, onChange, className }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const selected = getSocialPlatform(value);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open]);

  return (
    <div ref={ref} className={cn("relative", className)}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex h-10 w-full items-center gap-2 rounded-md border border-input bg-card px-3 text-sm"
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <SocialIcon platform={value} className="h-5 w-5 shrink-0" />
        <span className="min-w-0 flex-1 truncate text-left">{selected?.name ?? value}</span>
        <ChevronDown className={cn("h-4 w-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div
          role="listbox"
          className="absolute left-0 right-0 top-full z-50 mt-1 max-h-64 overflow-y-auto rounded-md border bg-card p-1 shadow-lg"
        >
          {SOCIAL_PLATFORMS.map((p) => (
            <button
              key={p.id}
              type="button"
              role="option"
              aria-selected={p.id === value}
              onClick={() => {
                onChange(p.id);
                setOpen(false);
              }}
              className={cn(
                "flex w-full items-center gap-2.5 rounded-sm px-2 py-2 text-left text-sm transition hover:bg-accent",
                p.id === value && "bg-accent",
              )}
            >
              <SocialIcon platform={p.id} className="h-5 w-5 shrink-0" />
              <span>{p.name}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
