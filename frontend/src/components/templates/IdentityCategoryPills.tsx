import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import type { GalleryCategory } from "@/lib/identity-gallery";
import { GALLERY_CATEGORIES } from "@/lib/identity-gallery";

type Props = {
  active: GalleryCategory;
  onChange: (category: GalleryCategory) => void;
  onPremiumStyles: () => void;
};

export function IdentityCategoryPills({ active, onChange, onPremiumStyles }: Props) {
  return (
    <div className="flex flex-wrap justify-center gap-2 sm:gap-2.5">
      {GALLERY_CATEGORIES.map((cat) => {
        const selected = active === cat.id;
        return (
          <motion.button
            key={cat.id}
            type="button"
            layout
            onClick={() => {
              if (cat.id === "premium-styles") {
                onPremiumStyles();
              } else {
                onChange(cat.id);
              }
            }}
            className={cn(
              "relative rounded-full px-4 py-2 text-sm font-medium transition-colors",
              selected
                ? "text-primary-foreground"
                : "border border-border/80 bg-card text-muted-foreground hover:border-primary/30 hover:text-foreground",
            )}
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.98 }}
          >
            {selected && (
              <motion.span
                layoutId="identity-category-pill"
                className="absolute inset-0 rounded-full bg-primary shadow-md shadow-primary/25"
                transition={{ type: "spring", stiffness: 400, damping: 30 }}
              />
            )}
            <span className="relative z-10">{cat.label}</span>
          </motion.button>
        );
      })}
    </div>
  );
}
