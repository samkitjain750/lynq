import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";

type Props = {
  onClick: () => void;
  disabled?: boolean;
};

export function LinkAddButton({ onClick, disabled }: Props) {
  return (
    <Button
      data-tour="add-link"
      onClick={onClick}
      disabled={disabled}
      className="mb-1 h-12 w-full rounded-full bg-brand text-base font-semibold text-brand-foreground hover:bg-brand/90"
    >
      <Plus className="mr-1.5 h-5 w-5" />
      Add
    </Button>
  );
}
