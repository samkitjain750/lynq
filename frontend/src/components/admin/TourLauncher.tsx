import { Link, useLocation } from "react-router-dom";
import { Compass, Sparkles } from "lucide-react";
import { startAdminGuidedTour } from "@/hooks/useAdminGuidedTour";
import { cn } from "@/lib/utils";

type Props = {
  variant?: "sidebar" | "mobile" | "card";
  className?: string;
};

export function TourLauncher({ variant = "sidebar", className }: Props) {
  const location = useLocation();
  const inTour = new URLSearchParams(location.search).get("tour") === "1";
  if (inTour) return null;

  if (variant === "mobile") {
    return (
      <Link
        to={startAdminGuidedTour()}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full border border-brand/25 bg-brand/10 px-3 py-1.5 text-xs font-semibold text-brand transition hover:bg-brand/15",
          className,
        )}
      >
        <Compass className="h-3.5 w-3.5" />
        Tour
      </Link>
    );
  }

  if (variant === "card") {
    return (
      <Link
        to={startAdminGuidedTour()}
        className={cn(
          "group flex items-start gap-3 rounded-xl border border-brand/20 bg-gradient-to-br from-brand/[0.08] via-background to-background p-4 transition hover:border-brand/35 hover:shadow-sm",
          className,
        )}
      >
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand/15 text-brand">
          <Compass className="h-5 w-5" />
        </span>
        <span className="min-w-0">
          <span className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
            Product tour
            <Sparkles className="h-3.5 w-3.5 text-brand" />
          </span>
          <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
            Walk through Links, Design, Contact Card, QR Studio, and Analytics — restart anytime.
          </span>
        </span>
      </Link>
    );
  }

  return (
    <Link
      to={startAdminGuidedTour()}
      className={cn(
        "flex w-full items-center gap-2.5 rounded-xl border border-brand/20 bg-gradient-to-r from-brand/[0.07] to-transparent px-3 py-2.5 text-sm font-medium text-foreground transition hover:border-brand/35 hover:from-brand/10",
        className,
      )}
    >
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand/15 text-brand">
        <Compass className="h-4 w-4" />
      </span>
      <span className="min-w-0 text-left leading-tight">
        <span className="block text-sm font-semibold">Product tour</span>
          <span className="block text-[11px] font-normal text-muted-foreground">Interactive walkthrough</span>
      </span>
    </Link>
  );
}
