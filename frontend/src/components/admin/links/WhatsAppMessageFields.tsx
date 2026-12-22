import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

type Props = {
  enabled: boolean;
  onEnabledChange: (enabled: boolean) => void;
  message: string;
  onMessageChange: (message: string) => void;
  onBlur?: () => void;
};

export function WhatsAppMessageFields({ enabled, onEnabledChange, message, onMessageChange, onBlur }: Props) {
  return (
    <div className="space-y-2 rounded-lg border border-emerald-500/25 bg-emerald-500/5 p-3">
      <div className="flex items-center justify-between gap-3">
        <div>
          <Label className="text-sm font-medium">Prefilled WhatsApp message</Label>
          <p className="text-xs text-muted-foreground">Optional — visitors can edit before sending</p>
        </div>
        <Switch
          checked={enabled}
          onCheckedChange={onEnabledChange}
          aria-label="Include prefilled WhatsApp message"
        />
      </div>
      {enabled && (
        <Textarea
          rows={3}
          maxLength={1000}
          value={message}
          onChange={(e) => onMessageChange(e.target.value)}
          onBlur={onBlur}
          placeholder="Hi! I'd like to know more about your products."
        />
      )}
    </div>
  );
}
