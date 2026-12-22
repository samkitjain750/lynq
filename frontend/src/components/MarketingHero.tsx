import { ReactNode } from "react";
import { cn } from "@/lib/utils";

type Props = {
  label?: string;
  title: string;
  description: string;
  children?: ReactNode;
  className?: string;
};

export function MarketingHero({ label, title, description, children, className }: Props) {
  return (
    <div className={cn("relative border-b border-border", className)}>
      <div className="pointer-events-none absolute inset-0 lynq-hero-glow" />
      <div className="container relative mx-auto max-w-2xl px-4 py-16 text-center sm:py-20">
        {label && (
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">{label}</p>
        )}
        <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl">{title}</h1>
        <p className="mt-4 text-lg text-muted-foreground">{description}</p>
        {children}
      </div>
    </div>
  );
}
