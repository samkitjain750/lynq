import { X } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  className?: string;
};

export function LinkCardPanel({ title, onClose, children, className }: Props) {
  return (
    <div className={cn("border-t bg-muted/40", className)}>
      <div className="flex items-center justify-between border-b bg-muted/60 px-4 py-2.5">
        <span className="text-sm font-semibold">{title}</span>
        <button
          type="button"
          onClick={onClose}
          className="rounded-md p-1 text-muted-foreground transition hover:bg-muted hover:text-foreground"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="p-4">{children}</div>
    </div>
  );
}

type IconProps = {
  active?: boolean;
  onClick: () => void;
  title: string;
  children: React.ReactNode;
  className?: string;
};

export function LinkCardToolIcon({ active, onClick, title, children, className }: IconProps) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className={cn(
        "flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition",
        active ? "bg-brand text-brand-foreground" : "hover:bg-muted hover:text-foreground",
        className,
      )}
    >
      {children}
    </button>
  );
}
