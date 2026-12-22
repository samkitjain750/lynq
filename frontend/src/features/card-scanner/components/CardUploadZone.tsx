import { useCallback, useRef, useState } from "react";
import { Camera, ImagePlus, Replace, Upload } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { resolveMediaUrl } from "@/lib/api";

type Props = {
  label: string;
  side: "front" | "back";
  imageUrl?: string | null;
  optional?: boolean;
  onUpload: (file: File) => Promise<void>;
  onSkip?: () => void;
  uploading?: boolean;
};

export function CardUploadZone({ label, side, imageUrl, optional, onUpload, onSkip, uploading }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  const handleFiles = useCallback(
    async (files: FileList | null) => {
      const file = files?.[0];
      if (!file?.type.startsWith("image/")) return;
      await onUpload(file);
    },
    [onUpload],
  );

  const preview = resolveMediaUrl(imageUrl ?? undefined);

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      <div className="flex h-9 shrink-0 items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-[#083060] dark:text-foreground">{label}</h3>
        {optional && onSkip && !imageUrl ? (
          <Button type="button" variant="ghost" size="sm" className="shrink-0 text-muted-foreground" onClick={onSkip}>
            Skip back side
          </Button>
        ) : (
          <span className="hidden sm:block sm:w-[108px]" aria-hidden />
        )}
      </div>

      <div
        className={cn(
          "relative flex h-[220px] flex-1 flex-col items-center justify-center rounded-2xl border-2 border-dashed transition-colors sm:h-[280px] md:h-[320px]",
          dragOver ? "border-primary bg-primary/5" : "border-[#083060]/15 bg-white dark:border-border dark:bg-card",
          preview && "border-solid p-2",
        )}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          void handleFiles(e.dataTransfer.files);
        }}
      >
        {preview ? (
          <div className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-xl">
            <img src={preview} alt={label} className="max-h-full max-w-full object-contain" />
            <div className="absolute inset-x-0 bottom-0 flex justify-center gap-2 bg-gradient-to-t from-black/50 to-transparent p-4">
              <Button type="button" size="sm" variant="secondary" disabled={uploading} onClick={() => inputRef.current?.click()}>
                <Replace className="mr-1.5 h-4 w-4" />
                Replace
              </Button>
              <label className="inline-flex cursor-pointer items-center rounded-md bg-secondary px-3 py-1.5 text-sm font-medium">
                <Camera className="mr-1.5 h-4 w-4" />
                Take photo
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  disabled={uploading}
                  onChange={(e) => void handleFiles(e.target.files)}
                />
              </label>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-4 px-6 py-8 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#083060]/[0.06] text-[#083060] dark:bg-muted">
              <ImagePlus className="h-7 w-7" />
            </div>
            <div>
              <p className="text-sm font-medium text-[#083060] dark:text-foreground">{side === "front" ? "Front of visiting card" : "Back of visiting card"}</p>
              <p className="mt-1 text-xs text-muted-foreground">Upload, drag & drop, or take a photo</p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-center">
              <Button type="button" variant="outline" size="sm" className="w-full sm:w-auto" disabled={uploading} onClick={() => inputRef.current?.click()}>
                <Upload className="mr-1.5 h-4 w-4" />
                Upload image
              </Button>
              <label className="inline-flex w-full cursor-pointer items-center justify-center rounded-md border border-input bg-background px-3 py-1.5 text-sm font-medium shadow-sm hover:bg-accent sm:w-auto">
                <Camera className="mr-1.5 h-4 w-4" />
                Take photo
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  disabled={uploading}
                  onChange={(e) => void handleFiles(e.target.files)}
                />
              </label>
            </div>
          </div>
        )}

        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          disabled={uploading}
          onChange={(e) => void handleFiles(e.target.files)}
        />
      </div>
    </div>
  );
}
