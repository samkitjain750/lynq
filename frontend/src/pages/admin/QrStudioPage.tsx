import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import QRCode from "qrcode";
import { api, type User } from "@/lib/api";
import { type QrAsset, qrScanUrl } from "@/lib/platform";
import { usePlatformFeatures } from "@/contexts/PlatformFeaturesContext";
import { useAdminQueryScope } from "@/hooks/useAdminQueryScope";
import { PlatformDisabled } from "@/components/admin/PlatformDisabled";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { Copy, Download, Eye, Pencil, QrCode, Star, Trash2 } from "lucide-react";
import { QrDesigner } from "@/features/qr-studio/components/QrDesigner";
import {
  designToStudioState,
  parseDesignSnapshot,
  type QrDesignSnapshot,
} from "@/features/qr-studio/lib/design-snapshot";
import { exportQr, renderQrPngDataUrl } from "@/features/qr-studio/lib/export";
import type { ExportFormat, Resolution } from "@/features/qr-studio/types";
import { DEFAULT_QR_STATE, RESOLUTION_OPTIONS } from "@/features/qr-studio/types";

const FORMATS: { id: ExportFormat; label: string }[] = [
  { id: "png", label: "PNG" },
  { id: "svg", label: "SVG" },
  { id: "pdf", label: "PDF" },
];

export default function QrStudioPage() {
  const { isEnabled } = usePlatformFeatures();
  if (!isEnabled("qrV2")) return <PlatformDisabled feature="QR Studio" />;
  return <QrStudioContent />;
}

function QrStudioContent() {
  return (
    <div className="flex h-full min-h-0 flex-col bg-muted/30">
      <Tabs defaultValue="designer" className="flex h-full min-h-0 flex-col">
        <div className="flex shrink-0 flex-col gap-4 border-b border-[#083060]/06 bg-background px-4 py-4 sm:flex-row sm:items-end sm:justify-between md:px-6 md:py-5">
          <div>
            <h1 className="text-[26px] font-semibold tracking-tight text-[#083060] dark:text-foreground">
              QR Studio
            </h1>
            <p className="mt-1 max-w-lg text-sm leading-relaxed text-[#083060]/55 dark:text-muted-foreground">
              <span className="font-medium text-[#083060]/70">Designer</span> creates and saves
              branded codes.{" "}
              <span className="font-medium text-[#083060]/70">My QR codes</span> is where you edit
              destinations, download, and set the showcase for your public page.
            </p>
          </div>

          <TabsList className="h-10 w-fit rounded-full bg-[#083060]/[0.06] p-1 dark:bg-muted">
            <TabsTrigger
              value="designer"
              className="rounded-full px-5 text-sm data-[state=active]:bg-white data-[state=active]:text-[#083060] data-[state=active]:shadow-sm dark:data-[state=active]:bg-card"
            >
              Designer
            </TabsTrigger>
            <TabsTrigger
              value="assets"
              className="rounded-full px-5 text-sm data-[state=active]:bg-white data-[state=active]:text-[#083060] data-[state=active]:shadow-sm dark:data-[state=active]:bg-card"
            >
              My QR codes
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent
          value="designer"
          className="mt-0 flex min-h-0 flex-1 flex-col overflow-hidden p-3 data-[state=inactive]:hidden md:p-4"
        >
          <QrDesigner />
        </TabsContent>

        <TabsContent
          value="assets"
          className="mt-0 min-h-0 flex-1 overflow-y-auto p-4 data-[state=inactive]:hidden md:p-6"
        >
          <div className="mx-auto max-w-5xl">
            <TrackableQrAssets />
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function TrackableQrAssets() {
  const scope = useAdminQueryScope();
  const qc = useQueryClient();
  const [previewQr, setPreviewQr] = useState<QrAsset | null>(null);

  const { data: profile } = useQuery({
    queryKey: ["my-profile", scope],
    queryFn: async () => (await api.get<User>("/users/profile")).data,
  });

  const { data: qrCodes = [], isLoading } = useQuery({
    queryKey: ["qr-assets", scope],
    queryFn: async () => (await api.get<{ qr_codes: QrAsset[] }>("/platform/qr")).data.qr_codes,
  });

  const removeQr = useMutation({
    mutationFn: async (id: string) => api.delete(`/platform/qr/${id}`),
    onSuccess: () => {
      toast.success("QR deleted");
      setPreviewQr(null);
      qc.invalidateQueries({ queryKey: ["qr-assets"] });
      qc.invalidateQueries({ queryKey: ["my-profile"] });
    },
  });

  const setShowcase = useMutation({
    mutationFn: async (id: string) => {
      const { data } = await api.put<User>("/users/profile", { showcase_qr_id: id });
      return data;
    },
    onSuccess: (data) => {
      qc.setQueryData(["my-profile", scope], data);
      qc.invalidateQueries({ queryKey: ["public-profile"] });
      toast.success("Set as showcase on your public link page");
    },
    onError: () => toast.error("Could not set showcase QR"),
  });

  if (isLoading) return <div className="h-64 animate-pulse rounded-xl bg-muted" />;

  const showcaseId = profile?.showcase_qr_id ?? null;

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-lg font-semibold text-[#083060]">My QR codes</h2>
        <p className="mt-1 text-sm text-[#083060]/55">
          Edit destinations without redesigning. Set one as showcase for Overview and your public
          page. Download PNG, SVG, or PDF at any resolution.
        </p>
      </div>

      {qrCodes.length === 0 ? (
        <Card className="rounded-2xl p-8 text-center text-sm text-muted-foreground">
          No QR codes yet. Open the <span className="font-medium">Designer</span> tab, turn on
          Dynamic QR, and generate to save one here.
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {qrCodes.map((qr) => (
            <QrCard
              key={qr.id}
              qr={qr}
              isShowcase={showcaseId === qr.id}
              onPreview={() => setPreviewQr(qr)}
              onDelete={() => removeQr.mutate(qr.id)}
              onSetShowcase={() => setShowcase.mutate(qr.id)}
              showcasePending={setShowcase.isPending}
            />
          ))}
        </div>
      )}

      <QrPreviewDialog
        qr={previewQr}
        open={Boolean(previewQr)}
        isShowcase={previewQr ? showcaseId === previewQr.id : false}
        onOpenChange={(open) => {
          if (!open) setPreviewQr(null);
        }}
        onDelete={() => {
          if (previewQr) removeQr.mutate(previewQr.id);
        }}
        onUpdated={(next) => {
          setPreviewQr(next);
          qc.invalidateQueries({ queryKey: ["qr-assets"] });
        }}
        onSetShowcase={() => {
          if (previewQr) setShowcase.mutate(previewQr.id);
        }}
        showcasePending={setShowcase.isPending}
      />
    </div>
  );
}

function studioStateForAsset(design: QrDesignSnapshot | null) {
  if (design) return designToStudioState(design);
  return {
    ...DEFAULT_QR_STATE,
    isDynamic: true,
    fgColor: "#000000",
    bgColor: "#FFFFFF",
    bodyStyle: "square" as const,
    eyeFrame: "square" as const,
    eyeBall: "square" as const,
    logoDataUrl: null,
    margin: 2,
  };
}

function QrCard({
  qr,
  isShowcase,
  onPreview,
  onDelete,
  onSetShowcase,
  showcasePending,
}: {
  qr: QrAsset;
  isShowcase: boolean;
  onPreview: () => void;
  onDelete: () => void;
  onSetShowcase: () => void;
  showcasePending: boolean;
}) {
  const scanUrl = qrScanUrl(qr.id);
  const [thumb, setThumb] = useState<string | null>(null);
  const design = parseDesignSnapshot(qr.design_json);

  useEffect(() => {
    let cancelled = false;
    setThumb(null);
    const snapshot = parseDesignSnapshot(qr.design_json);

    const run = async () => {
      try {
        if (snapshot) {
          const dataUrl = await renderQrPngDataUrl(designToStudioState(snapshot), 280, scanUrl);
          if (!cancelled) setThumb(dataUrl);
          return;
        }
        const dataUrl = await QRCode.toDataURL(scanUrl, { width: 160, margin: 1 });
        if (!cancelled) setThumb(dataUrl);
      } catch {
        if (!cancelled) {
          try {
            setThumb(await QRCode.toDataURL(scanUrl, { width: 160, margin: 1 }));
          } catch {
            /* ignore */
          }
        }
      }
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, [scanUrl, qr.design_json]);

  async function copyScanUrl() {
    await navigator.clipboard.writeText(scanUrl);
    toast.success("Scan URL copied");
  }

  return (
    <Card className="rounded-2xl p-4">
      <div className="flex gap-4">
        <button
          type="button"
          onClick={onPreview}
          className="flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden rounded-2xl border bg-white transition hover:ring-2 hover:ring-[#083060]/25"
          style={design && !design.bgTransparent ? { backgroundColor: design.bgColor } : undefined}
          aria-label="Preview QR code"
        >
          {thumb ? (
            <img src={thumb} alt="" className="h-full w-full object-contain" />
          ) : (
            <QrCode className="h-8 w-8 animate-pulse text-muted-foreground" />
          )}
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-semibold">{qr.label ?? "Untitled QR"}</p>
              <div className="mt-1 flex flex-wrap gap-1.5">
                <Badge variant="secondary" className="capitalize">
                  {qr.qr_type}
                </Badge>
                {design && (
                  <Badge variant="outline" className="border-[#083060]/20 text-[#083060]">
                    Designed
                  </Badge>
                )}
                {isShowcase && (
                  <Badge className="bg-[#DEBB00] text-[#083060] hover:bg-[#DEBB00]">Showcase</Badge>
                )}
              </div>
            </div>
            <Button variant="ghost" size="icon" onClick={onDelete} aria-label="Delete QR">
              <Trash2 className="h-4 w-4 text-destructive" />
            </Button>
          </div>
          <p className="mt-2 truncate text-xs text-muted-foreground">{qr.target_path}</p>
          <p className="text-xs text-muted-foreground">{qr.scan_count} scans</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button variant="outline" size="sm" className="rounded-xl" onClick={onPreview}>
              <Eye className="mr-1 h-3 w-3" /> Preview
            </Button>
            <Button variant="outline" size="sm" className="rounded-xl" onClick={onPreview}>
              <Pencil className="mr-1 h-3 w-3" /> Edit
            </Button>
            <Button variant="outline" size="sm" className="rounded-xl" onClick={copyScanUrl}>
              <Copy className="mr-1 h-3 w-3" /> URL
            </Button>
            {design && !isShowcase && (
              <Button
                variant="outline"
                size="sm"
                className="rounded-xl"
                disabled={showcasePending}
                onClick={onSetShowcase}
              >
                <Star className="mr-1 h-3 w-3" /> Showcase
              </Button>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
}

function QrPreviewDialog({
  qr,
  open,
  isShowcase,
  onOpenChange,
  onDelete,
  onUpdated,
  onSetShowcase,
  showcasePending,
}: {
  qr: QrAsset | null;
  open: boolean;
  isShowcase: boolean;
  onOpenChange: (open: boolean) => void;
  onDelete: () => void;
  onUpdated: (qr: QrAsset) => void;
  onSetShowcase: () => void;
  showcasePending: boolean;
}) {
  const scanUrl = qr ? qrScanUrl(qr.id) : "";
  const design = qr ? parseDesignSnapshot(qr.design_json) : null;
  const [previewSrc, setPreviewSrc] = useState<string | null>(null);
  const [format, setFormat] = useState<ExportFormat>("png");
  const [resolution, setResolution] = useState<Resolution>(1500);
  const [busy, setBusy] = useState(false);
  const [label, setLabel] = useState("");
  const [targetPath, setTargetPath] = useState("");

  useEffect(() => {
    if (!qr || !open) return;
    setLabel(qr.label ?? "");
    setTargetPath(qr.target_path);
  }, [qr?.id, open, qr?.label, qr?.target_path]);

  useEffect(() => {
    if (!qr || !open) {
      setPreviewSrc(null);
      return;
    }

    let cancelled = false;
    setPreviewSrc(null);
    const snapshot = parseDesignSnapshot(qr.design_json);
    const state = studioStateForAsset(snapshot);

    const run = async () => {
      try {
        const dataUrl = await renderQrPngDataUrl(state, 480, scanUrl);
        if (!cancelled) setPreviewSrc(dataUrl);
      } catch {
        try {
          const fallback = await QRCode.toDataURL(scanUrl, { width: 320, margin: 1 });
          if (!cancelled) setPreviewSrc(fallback);
        } catch {
          /* ignore */
        }
      }
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, [qr, open, scanUrl]);

  const saveFields = useMutation({
    mutationFn: async () => {
      if (!qr) throw new Error("No QR");
      const { data } = await api.put<{ qr_code: QrAsset }>(`/platform/qr/${qr.id}`, {
        label: label.trim() || null,
        target_path: targetPath.trim(),
      });
      return data.qr_code;
    },
    onSuccess: (next) => {
      onUpdated(next);
      toast.success("Destination updated — scans still use the same QR pattern");
    },
    onError: (err) => {
      toast.error(
        (err as { response?: { data?: { error?: string } } }).response?.data?.error ??
          "Could not update QR",
      );
    },
  });

  async function handleDownload() {
    if (!qr) return;
    setBusy(true);
    try {
      const snapshot = parseDesignSnapshot(qr.design_json);
      const state = studioStateForAsset(snapshot);
      await exportQr(state, format, resolution, { dataOverride: scanUrl });
      toast.success(`${format.toUpperCase()} downloaded`);
    } catch {
      toast.error("Download failed");
    } finally {
      setBusy(false);
    }
  }

  async function copyScanUrl() {
    if (!scanUrl) return;
    await navigator.clipboard.writeText(scanUrl);
    toast.success("Scan URL copied");
  }

  const dirty =
    Boolean(qr) &&
    ((label.trim() || "") !== (qr?.label ?? "").trim() ||
      targetPath.trim() !== (qr?.target_path ?? "").trim());

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto rounded-[22px] border-[#083060]/08 p-6">
        <DialogHeader>
          <DialogTitle className="text-[#083060]">{qr?.label ?? "QR preview"}</DialogTitle>
        </DialogHeader>

        {qr && (
          <div className="space-y-5">
            <div
              className="mx-auto flex aspect-square w-full max-w-[320px] items-center justify-center overflow-hidden rounded-2xl border bg-white p-2 shadow-sm"
              style={
                design && !design.bgTransparent ? { backgroundColor: design.bgColor } : undefined
              }
            >
              {previewSrc ? (
                <img src={previewSrc} alt="" className="h-full w-full object-contain" />
              ) : (
                <QrCode className="h-10 w-10 animate-pulse text-muted-foreground" />
              )}
            </div>

            <p className="text-center text-xs text-[#083060]/45">{qr.scan_count} scans</p>

            <div className="space-y-3 rounded-2xl bg-[#F7F8FA] p-4 ring-1 ring-[#083060]/08">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#083060]/50">
                Edit destination
              </p>
              <div className="space-y-1.5">
                <Label className="text-xs text-[#083060]/55">Label</Label>
                <Input
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  placeholder="Contact card"
                  maxLength={120}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-[#083060]/55">Target path or URL</Label>
                <Input
                  value={targetPath}
                  onChange={(e) => setTargetPath(e.target.value)}
                  placeholder="/username, https://…, tel:…, mailto:…"
                  maxLength={500}
                />
                <p className="text-[11px] leading-relaxed text-[#083060]/50">
                  Change WhatsApp, contact, or any URL without regenerating the design. The printed
                  QR still points at the same scan link.
                </p>
              </div>
              <Button
                className="w-full rounded-xl bg-[#083060] text-white hover:bg-[#0a3d7a]"
                disabled={!dirty || !targetPath.trim() || saveFields.isPending}
                onClick={() => saveFields.mutate()}
              >
                {saveFields.isPending ? "Saving…" : "Save destination"}
              </Button>
            </div>

            <div>
              <Label className="mb-2.5 block text-[11px] font-semibold uppercase tracking-wider text-[#083060]/50">
                Format
              </Label>
              <div className="grid grid-cols-3 gap-2">
                {FORMATS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFormat(f.id)}
                    className={
                      format === f.id
                        ? "rounded-xl bg-[#083060] py-2.5 text-xs font-semibold text-white"
                        : "rounded-xl bg-[#F7F8FA] py-2.5 text-xs font-medium text-[#083060]/70 ring-1 ring-[#083060]/08"
                    }
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <Label className="mb-2.5 block text-[11px] font-semibold uppercase tracking-wider text-[#083060]/50">
                Resolution
              </Label>
              <div className="flex flex-col gap-2">
                {RESOLUTION_OPTIONS.map((o) => (
                  <button
                    key={o.value}
                    type="button"
                    onClick={() => setResolution(o.value)}
                    className={
                      resolution === o.value
                        ? "rounded-xl bg-[#083060] px-4 py-2.5 text-left text-sm font-medium text-white"
                        : "rounded-xl bg-[#F7F8FA] px-4 py-2.5 text-left text-sm text-[#083060]/70 ring-1 ring-[#083060]/08"
                    }
                  >
                    {o.label} <span className="opacity-70">· {o.hint}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <Button
                className="flex-1 rounded-xl bg-[#083060] text-white hover:bg-[#0a3d7a]"
                disabled={busy}
                onClick={() => void handleDownload()}
              >
                <Download className="mr-2 h-4 w-4" />
                {busy ? "Preparing…" : `Download ${format.toUpperCase()}`}
              </Button>
              <Button variant="outline" className="rounded-xl" onClick={() => void copyScanUrl()}>
                <Copy className="mr-1 h-3.5 w-3.5" /> URL
              </Button>
              {design && !isShowcase && (
                <Button
                  variant="outline"
                  className="rounded-xl"
                  disabled={showcasePending}
                  onClick={onSetShowcase}
                >
                  <Star className="mr-1 h-3.5 w-3.5" /> Showcase
                </Button>
              )}
              <Button
                variant="ghost"
                className="rounded-xl text-destructive hover:text-destructive"
                onClick={onDelete}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
