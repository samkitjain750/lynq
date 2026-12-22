import { cn } from "@/lib/utils";
import type { AddItemKind } from "@/lib/add-link-catalog";
import { Link2, Share2 } from "lucide-react";

type Props = {
  highlight?: AddItemKind | "both";
  className?: string;
};

export function AddPlacementGuide({ highlight = "both", className }: Props) {
  const showIcons = highlight === "both" || highlight === "social";
  const showButtons = highlight === "both" || highlight === "link";

  return (
    <div className={cn("rounded-xl border bg-muted/30 p-3", className)}>
      <p className="mb-2 text-xs font-medium text-muted-foreground">Where it appears on your page</p>
      <div className="mx-auto max-w-[200px] rounded-lg border bg-card p-3 shadow-sm">
        <div className="mx-auto h-8 w-8 rounded-full bg-muted" />
        <div className="mx-auto mt-1.5 h-2 w-16 rounded bg-muted" />
        <div
          className={cn(
            "mt-2 flex justify-center gap-1 rounded-md px-1 py-1 transition",
            showIcons && "bg-brand/10 ring-1 ring-brand/30",
          )}
        >
          {[0, 1, 2].map((i) => (
            <span key={i} className="h-4 w-4 rounded-full bg-muted-foreground/25" />
          ))}
        </div>
        {showIcons && (
          <p className="mt-1 flex items-center justify-center gap-1 text-[10px] font-medium text-brand">
            <Share2 className="h-3 w-3" />
            Icon row
          </p>
        )}
        <div className={cn("mt-2 space-y-1.5", !showIcons && "mt-3")}>
          {[0, 1].map((i) => (
            <div
              key={i}
              className={cn(
                "h-5 rounded-md bg-muted-foreground/15 transition",
                showButtons && "bg-brand/20 ring-1 ring-brand/25",
              )}
            />
          ))}
        </div>
        {showButtons && (
          <p className="mt-1 flex items-center justify-center gap-1 text-[10px] font-medium text-brand">
            <Link2 className="h-3 w-3" />
            Link buttons
          </p>
        )}
      </div>
    </div>
  );
}

export function AddKindBadge({ kind }: { kind: AddItemKind }) {
  const isIcon = kind === "social";
  return (
    <span
      className={cn(
        "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
        isIcon ? "bg-violet-500/10 text-violet-700 dark:text-violet-300" : "bg-sky-500/10 text-sky-700 dark:text-sky-300",
      )}
    >
      {isIcon ? "Icon" : "Button"}
    </span>
  );
}

export function placementLabel(kind: AddItemKind): string {
  return kind === "social" ? "Below your bio · icon row" : "Main links list · full-width button";
}
