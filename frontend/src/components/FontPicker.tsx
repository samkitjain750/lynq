import { useEffect, useMemo, useRef, useState } from "react";
import { GOOGLE_FONTS, fontCssFamily, loadGoogleFont, loadGoogleFontsBatch } from "@/lib/google-fonts";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { Check, ChevronDown, Search } from "lucide-react";

function FontOption({
  font,
  selected,
  onSelect,
}: {
  font: string;
  selected: boolean;
  onSelect: () => void;
}) {
  const ref = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    loadGoogleFont(font);
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) loadGoogleFont(font);
      },
      { rootMargin: "80px" },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [font]);

  return (
    <li>
      <button
        ref={ref}
        type="button"
        className={cn(
          "flex w-full items-center gap-2 rounded-sm px-2 py-2.5 text-left hover:bg-accent",
          selected && "bg-accent",
        )}
        style={{ fontFamily: fontCssFamily(font) }}
        onClick={onSelect}
      >
        {selected ? <Check className="h-4 w-4 shrink-0 font-sans" /> : <span className="w-4 shrink-0" />}
        <span className="truncate text-base leading-none">{font}</span>
      </button>
    </li>
  );
}

export function FontPicker({ value, onChange }: { value: string; onChange: (font: string) => void }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);

  const options = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return GOOGLE_FONTS;
    return GOOGLE_FONTS.filter((f) => f.toLowerCase().includes(q));
  }, [query]);

  useEffect(() => {
    if (value) loadGoogleFont(value);
  }, [value]);

  useEffect(() => {
    if (!open) return;
    loadGoogleFontsBatch([...options]);
  }, [open, options]);

  useEffect(() => {
    if (!open) return;
    function onDoc(e: MouseEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between rounded-md border border-input bg-card px-3 py-2 text-left text-sm"
        style={{ fontFamily: fontCssFamily(value) }}
      >
        <span className="truncate text-base">{value}</span>
        <ChevronDown className="h-4 w-4 shrink-0 opacity-50" />
      </button>
      {open && (
        <div className="absolute z-50 mt-1 w-full rounded-md border bg-popover shadow-lg">
          <div className="border-b p-2">
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                className="pl-8 font-sans"
                placeholder="Search 200 Google Fonts…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                autoFocus
              />
            </div>
          </div>
          <ul className="max-h-60 overflow-y-auto p-1">
            {options.length === 0 && (
              <li className="px-3 py-6 text-center text-sm text-muted-foreground">No fonts found</li>
            )}
            {options.map((font) => (
              <FontOption
                key={font}
                font={font}
                selected={value === font}
                onSelect={() => {
                  onChange(font);
                  setOpen(false);
                  setQuery("");
                }}
              />
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
