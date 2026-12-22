import { useCallback, useEffect, useState } from "react";
import Cropper, { type Area } from "react-easy-crop";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";

type Props = {
  open: boolean;
  imageSrc: string | null;
  onClose: () => void;
  onComplete: (bbox: { x: number; y: number; width: number; height: number }) => Promise<void>;
};

export function CardLogoSelectDialog({ open, imageSrc, onClose, onComplete }: Props) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const [naturalSize, setNaturalSize] = useState<{ width: number; height: number } | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) {
      setCrop({ x: 0, y: 0 });
      setZoom(1);
      setCroppedAreaPixels(null);
      setNaturalSize(null);
    }
  }, [open]);

  useEffect(() => {
    if (!imageSrc || !open) return;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => setNaturalSize({ width: img.naturalWidth, height: img.naturalHeight });
    img.src = imageSrc;
  }, [imageSrc, open]);

  const onCropComplete = useCallback((_: Area, pixels: Area) => {
    setCroppedAreaPixels(pixels);
  }, []);

  async function apply() {
    if (!croppedAreaPixels || !naturalSize) return;
    setSaving(true);
    try {
      const bbox = {
        x: croppedAreaPixels.x / naturalSize.width,
        y: croppedAreaPixels.y / naturalSize.height,
        width: croppedAreaPixels.width / naturalSize.width,
        height: croppedAreaPixels.height / naturalSize.height,
      };
      await onComplete(bbox);
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90dvh] w-[calc(100vw-2rem)] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Select logo from card</DialogTitle>
        </DialogHeader>
        {imageSrc && (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Drag and resize the box to frame the logo on the visiting card.
            </p>
            <div className="relative h-56 overflow-hidden rounded-lg bg-muted sm:h-80">
              <Cropper
                image={imageSrc}
                crop={crop}
                zoom={zoom}
                cropShape="rect"
                showGrid
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onCropComplete={onCropComplete}
              />
            </div>
            <div className="space-y-2">
              <Label className="text-xs">Zoom</Label>
              <Slider value={[zoom]} min={1} max={4} step={0.05} onValueChange={(v) => setZoom(v[0])} />
            </div>
          </div>
        )}
        <DialogFooter className="flex-col gap-2 sm:flex-row">
          <Button variant="outline" className="w-full sm:w-auto" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button className="w-full sm:w-auto" onClick={() => void apply()} disabled={saving || !croppedAreaPixels || !naturalSize}>
            {saving ? "Saving…" : "Use selection"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
