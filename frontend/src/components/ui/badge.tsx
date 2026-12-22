import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
  {
    variants: {
      variant: {
        default: "border-transparent bg-primary text-primary-foreground shadow hover:bg-primary/80",
        secondary:
          "border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/80",
        destructive:
          "border-transparent bg-destructive text-destructive-foreground shadow hover:bg-destructive/80",
        outline: "text-foreground",
        free: "rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-xs font-semibold text-[#CBD5E1]",
        pro: "rounded-full border border-[#4A6CFF]/40 bg-[#4A6CFF]/15 px-4 py-1.5 text-xs font-semibold text-white",
        business: "rounded-full border border-[#7A3CFF]/40 bg-[#7A3CFF]/10 px-4 py-1.5 text-xs font-semibold text-[#D8B4FE]",
        enterprise: "rounded-full border border-[#FCD34D]/35 bg-[#FCD34D]/10 px-4 py-1.5 text-xs font-semibold text-[#FCD34D]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
