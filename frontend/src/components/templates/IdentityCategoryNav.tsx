import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import type { GalleryCategory } from "@/lib/identity-gallery";
import { GALLERY_CATEGORIES } from "@/lib/identity-gallery";
import { IP } from "@/lib/identity-page-tokens";

type Props = {
  active: GalleryCategory;
  onChange: (c: GalleryCategory) => void;
  onPremium: () => void;
  sticky?: boolean;
};

export function IdentityCategoryNav({ active, onChange, onPremium, sticky }: Props) {
  return (
    <div
      className={cn(
        "z-30 border-b border-slate-200 bg-[#F8FAFC]/95 backdrop-blur-xl",
        sticky && "sticky top-16 z-30 shadow-sm",
      )}
    >
      <div className="mx-auto flex max-w-[1400px] justify-start gap-2 overflow-x-auto px-4 py-4 scroll-smooth sm:justify-center sm:px-6 sm:py-5 lg:px-8 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {GALLERY_CATEGORIES.map((cat) => {
          const selected = active === cat.id;
          return (
            <motion.button
              key={cat.id}
              type="button"
              onClick={() => (cat.id === "premium-styles" ? onPremium() : onChange(cat.id))}
              className={cn(
                "shrink-0 rounded-full px-5 py-2.5 text-sm font-semibold transition-colors",
                selected
                  ? "bg-[#0F172A] text-white shadow-lg"
                  : "bg-white ring-1 ring-slate-200 hover:ring-slate-300",
              )}
              style={{ color: selected ? "#fff" : IP.body }}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              {cat.label}
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
