import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = {
  onInsert: () => void;
  active?: boolean;
};

export function LinkInsertDivider({ onInsert, active }: Props) {
  return (
    <div
      className={cn(
        "group relative flex h-3 items-center justify-center transition-all",
        active ? "h-8" : "hover:h-8",
      )}
    >
      <div
        className={cn(
          "absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-border transition-opacity",
          active ? "opacity-0" : "opacity-0 group-hover:opacity-100",
        )}
      />
      <div
        className={cn(
          "absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-brand transition-opacity",
          active ? "opacity-100" : "opacity-0 group-hover:opacity-100",
        )}
      />
      <button
        type="button"
        onClick={onInsert}
        aria-label="Add link here"
        className={cn(
          "relative z-10 flex h-6 w-6 items-center justify-center rounded-full bg-brand text-brand-foreground shadow-sm transition-all hover:scale-110",
          active ? "scale-100 opacity-100" : "scale-75 opacity-0 group-hover:scale-100 group-hover:opacity-100",
        )}
      >
        <Plus className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
