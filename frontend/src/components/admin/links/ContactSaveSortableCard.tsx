import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Contact, GripVertical } from "lucide-react";
import { Link } from "react-router-dom";
import type { CSSProperties } from "react";
import { CONTACT_SAVE_SORTABLE_ID } from "@/lib/contact-save-position";
import { cn } from "@/lib/utils";

type Props = {
  className?: string;
};

export function ContactSaveSortableCard({ className }: Props) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: CONTACT_SAVE_SORTABLE_ID,
  });

  // Translate only — full Transform includes scale and stretches the card while dragging
  const style: CSSProperties = {
    transform: CSS.Translate.toString(transform),
    transition: isDragging ? undefined : transition,
    zIndex: isDragging ? 40 : undefined,
    position: "relative",
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "relative w-full shrink-0 rounded-2xl border border-primary/20 bg-primary/5",
        isDragging && "z-40 cursor-grabbing bg-primary/10 opacity-95 shadow-lg ring-1 ring-primary/30",
        className,
      )}
      data-tour="contact-save-card"
    >
      <div className="flex h-[58px] items-center gap-2 px-3">
        <button
          type="button"
          className="touch-none rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
          aria-label="Drag to reorder Save contact"
          {...attributes}
          {...listeners}
        >
          <GripVertical className="h-4 w-4" />
        </button>
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Contact className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1 overflow-hidden">
          <p className="truncate text-sm font-semibold text-foreground">Save contact</p>
          <p className="truncate text-xs text-muted-foreground">
            Downloads your vCard ·{" "}
            <Link to="/admin/contact-card" className="font-medium text-foreground underline-offset-2 hover:underline">
              Edit card
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
