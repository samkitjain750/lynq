import { ReactNode } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { cn } from "@/lib/utils";

type Props = {
  children: ReactNode;
  className?: string;
  mainClassName?: string;
};

export function MarketingLayout({ children, className, mainClassName }: Props) {
  return (
    <div className={cn("flex min-h-screen flex-col overflow-x-hidden bg-background text-foreground", className)}>
      <SiteHeader />
      <main className={cn("flex-1 overflow-x-hidden", mainClassName)}>{children}</main>
      <SiteFooter />
    </div>
  );
}
