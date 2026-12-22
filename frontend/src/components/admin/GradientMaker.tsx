import { useEffect, useMemo, useState } from "react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import { Plus, Trash2 } from "lucide-react";
import {
  addGradientColor,
  buildLinearGradient,
  GRADIENT_DIRECTIONS,
  parseLinearGradient,
  removeGradientColor,
  updateGradientColor,
  type GradientConfig,
} from "@/lib/gradient-css";
import { cn } from "@/lib/utils";

type Props = {
  value: string | null;
  fallbackFrom?: string;
  onChange: (css: string) => void;
};

function ColorStopRow({
  label,
  value,
  onChange,
  onRemove,
  canRemove,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  onRemove?: () => void;
  canRemove: boolean;
}) {
  return (
    <div className="flex items-end gap-2">
      <div className="min-w-0 flex-1 space-y-2">
        <Label className="text-sm font-medium">{label}</Label>
        <div className="flex items-center gap-3">
          <Input value={value} onChange={(e) => onChange(e.target.value)} className="font-mono text-sm" />
          <label className="relative h-10 w-10 shrink-0 cursor-pointer overflow-hidden rounded-full border shadow-sm">
            <input
              type="color"
              value={value.length === 7 ? value : "#000000"}
              onChange={(e) => onChange(e.target.value)}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            />
            <span className="block h-full w-full" style={{ background: value }} />
          </label>
        </div>
      </div>
      {canRemove && (
        <Button type="button" variant="ghost" size="icon" className="mb-0.5 shrink-0 text-muted-foreground" onClick={onRemove} aria-label="Remove color">
          <Trash2 className="h-4 w-4" />
        </Button>
      )}
    </div>
  );
}

export function GradientMaker({ value, fallbackFrom = "#0f172a", onChange }: Props) {
  const parsed = useMemo(() => parseLinearGradient(value, fallbackFrom), [value, fallbackFrom]);
  const [config, setConfig] = useState<GradientConfig>(parsed);
  const [showAdvanced, setShowAdvanced] = useState(false);

  useEffect(() => {
    setConfig(parsed);
  }, [parsed.angle, parsed.colors.join("|")]);

  const preview = buildLinearGradient(config);

  function emit(next: GradientConfig) {
    setConfig(next);
    onChange(buildLinearGradient(next));
  }

  return (
    <div className="space-y-5">
      <div
        className="h-28 w-full overflow-hidden rounded-xl border shadow-inner"
        style={{ background: preview }}
        aria-label="Gradient preview"
      />

      <div className="space-y-2">
        <Label className="text-sm font-medium">Direction</Label>
        <div className="flex flex-wrap gap-2">
          {GRADIENT_DIRECTIONS.map((d) => (
            <button
              key={d.angle}
              type="button"
              onClick={() => emit({ ...config, angle: d.angle })}
              className={cn(
                "flex h-10 w-10 items-center justify-center rounded-lg border-2 text-sm font-medium transition",
                config.angle === d.angle ? "border-foreground bg-muted/50" : "border-border hover:border-muted-foreground/40",
              )}
              title={`${d.angle}°`}
            >
              {d.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <Label className="text-sm font-medium">Angle ({Math.round(config.angle)}°)</Label>
        <Slider
          value={[config.angle]}
          min={0}
          max={360}
          step={1}
          onValueChange={(v) => emit({ ...config, angle: v[0] })}
        />
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Label className="text-sm font-medium">Colors ({config.colors.length})</Label>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 text-xs"
            disabled={config.colors.length >= 8}
            onClick={() => emit(addGradientColor(config))}
          >
            <Plus className="mr-1 h-3.5 w-3.5" /> Add color
          </Button>
        </div>
        <div className="space-y-3">
          {config.colors.map((color, index) => (
            <ColorStopRow
              key={index}
              label={index === 0 ? "Start color" : index === config.colors.length - 1 ? "End color" : `Color ${index + 1}`}
              value={color}
              onChange={(v) => emit(updateGradientColor(config, index, v))}
              onRemove={() => emit(removeGradientColor(config, index))}
              canRemove={config.colors.length > 2}
            />
          ))}
        </div>
        <p className="text-[11px] text-muted-foreground">
          Add up to 8 colors for a multicolor gradient. Stops are spaced evenly.
        </p>
      </div>

      <div>
        <button
          type="button"
          onClick={() => setShowAdvanced((s) => !s)}
          className="text-xs text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
        >
          {showAdvanced ? "Hide" : "Show"} advanced CSS
        </button>
        {showAdvanced && (
          <Input
            className="mt-2 font-mono text-xs"
            value={preview}
            onChange={(e) => onChange(e.target.value)}
          />
        )}
      </div>
    </div>
  );
}
