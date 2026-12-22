import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Copy, Download, Palette, QrCode, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { api, type User } from "@/lib/api";
import { BRAND } from "@/lib/branding";
import { usePlatformFeatures } from "@/contexts/PlatformFeaturesContext";
import { useAdminQueryScope } from "@/hooks/useAdminQueryScope";
import { type QrAsset, qrScanUrl } from "@/lib/platform";
import {
  designToStudioState,
  parseDesignSnapshot,
} from "@/features/qr-studio/lib/design-snapshot";
import { exportQr, renderQrPngDataUrl } from "@/features/qr-studio/lib/export";
import type { ExportFormat, Resolution } from "@/features/qr-studio/types";
import { RESOLUTION_OPTIONS } from "@/features/qr-studio/types";

type Props = {
  username: string;
};

const PREVIEW_CSS_PX = 220;
const PREVIEW_RENDER_PX = 640;

const FORMATS: { id: ExportFormat; label: string }[] = [
  { id: "png", label: "PNG" },
  { id: "svg", label: "SVG" },
  { id: "pdf", label: "PDF" },
];

function qrLabel(qr: QrAsset): string {
  const label = qr.label?.trim();
  if (label) return label;
  return qr.target_path || "Untitled QR";
}

export function ProfileQrCard({ username }: Props) {
  const profileUrl = `${window.location.origin}/${username}`;
  const { isEnabled } = usePlatformFeatures();
  const scope = useAdminQueryScope();
  const qc = useQueryClient();
  const qrStudioOn = isEnabled("qrV2");

  const { data: profile } = useQuery({
    queryKey: ["my-profile", scope],
    queryFn: async () => (await api.get<User>("/users/profile")).data,
    enabled: qrStudioOn,
  });

  const { data: qrCodes = [], isLoading, isFetched } = useQuery({
    queryKey: ["qr-assets", scope],
    queryFn: async () => (await api.get<{ qr_codes: QrAsset[] }>("/platform/qr")).data.qr_codes,
    enabled: qrStudioOn,
  });

  const designed = useMemo(
    () => qrCodes.filter((a) => Boolean(a.design_json)),
    [qrCodes],
  );

  const [pendingId, setPendingId] = useState<string | null>(null);
  const selectedId = pendingId ?? profile?.showcase_qr_id ?? "";

  useEffect(() => {
    if (pendingId === null) return;
    if ((profile?.showcase_qr_id ?? "") === pendingId) setPendingId(null);
  }, [profile?.showcase_qr_id, pendingId]);

  const selected = useMemo(() => {
    if (!selectedId) return null;
    return designed.find((q) => q.id === selectedId) ?? null;
  }, [designed, selectedId]);

  const design = selected ? parseDesignSnapshot(selected.design_json) : null;

  const [previewSrc, setPreviewSrc] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [captionDraft, setCaptionDraft] = useState("");
  const [format, setFormat] = useState<ExportFormat>("png");
  const [resolution, setResolution] = useState<Resolution>(1500);

  useEffect(() => {
    setCaptionDraft(profile?.showcase_qr_caption ?? "");
  }, [profile?.showcase_qr_caption]);

  const saveShowcase = useMutation({
    mutationFn: async (id: string) => {
      const { data } = await api.put<User>("/users/profile", {
        showcase_qr_id: id || null,
      });
      return { data, id };
    },
    onMutate: (id) => {
      setPendingId(id);
    },
    onSuccess: ({ data, id }) => {
      qc.setQueryData(["my-profile", scope], data);
      qc.invalidateQueries({ queryKey: ["public-profile", username] });
      toast.success(id ? "Showcase QR updated — visible on your link page" : "Showcase QR cleared");
    },
    onError: (err) => {
      setPendingId(null);
      toast.error(
        (err as { response?: { data?: { error?: string } } }).response?.data?.error ??
          "Could not save showcase QR",
      );
    },
  });

  const saveCaption = useMutation({
    mutationFn: async (caption: string) => {
      const { data } = await api.put<User>("/users/profile", {
        showcase_qr_caption: caption.trim() || null,
      });
      return data;
    },
    onSuccess: (data) => {
      qc.setQueryData(["my-profile", scope], data);
      qc.invalidateQueries({ queryKey: ["public-profile", username] });
      toast.success("QR label saved");
    },
    onError: () => toast.error("Could not save QR label"),
  });

  function commitCaption() {
    const next = captionDraft.trim();
    const saved = (profile?.showcase_qr_caption ?? "").trim();
    if (next === saved) return;
    saveCaption.mutate(next);
  }

  const displayCaption = captionDraft.trim() || "View on mobile";
  const selectValue =
    selectedId && isFetched && !designed.some((q) => q.id === selectedId) ? "" : selectedId;

  useEffect(() => {
    if (!selected || !design) {
      setPreviewSrc(null);
      return;
    }

    let cancelled = false;
    setPreviewSrc(null);
    const scanUrl = qrScanUrl(selected.id);
    const state = { ...designToStudioState(design), margin: Math.min(design.margin, 2) };

    const run = async () => {
      try {
        const dataUrl = await renderQrPngDataUrl(state, PREVIEW_RENDER_PX, scanUrl);
        if (!cancelled) setPreviewSrc(dataUrl);
      } catch {
        if (!cancelled) setPreviewSrc(null);
      }
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, [selected?.id, selected?.design_json]);

  async function copyUrl() {
    await navigator.clipboard.writeText(profileUrl);
    toast.success("URL copied");
  }

  async function handleDownload() {
    if (!selected || !design) return;
    setDownloading(true);
    try {
      await exportQr(designToStudioState(design), format, resolution, {
        dataOverride: qrScanUrl(selected.id),
      });
      toast.success(`${format.toUpperCase()} downloaded`);
    } catch {
      toast.error("Download failed");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <Card className="mb-6 p-6">
      <div className="mb-5 rounded-xl bg-[#083060]/[0.04] px-4 py-3 text-sm leading-relaxed text-[#083060]/70">
        <span className="font-semibold text-[#083060]">Showcase QR</span> is what visitors see on
        your public page (desktop).{" "}
        <span className="font-semibold text-[#083060]">QR Studio → Designer</span> creates codes;{" "}
        <span className="font-semibold text-[#083060]">My QR codes</span> edits destinations and
        downloads.
      </div>

      <div className="flex flex-col gap-6 md:flex-row md:items-start">
        <div className="flex w-full shrink-0 flex-col items-center gap-3 md:w-[220px]">
          {qrStudioOn ? (
            isLoading ? (
              <div
                className="flex items-center justify-center rounded-xl border bg-muted/40"
                style={{ width: PREVIEW_CSS_PX, height: PREVIEW_CSS_PX }}
              >
                <QrCode className="h-12 w-12 animate-pulse text-muted-foreground" />
              </div>
            ) : selected && design ? (
              <>
                <p className="max-w-[220px] text-center text-xs font-medium text-muted-foreground">
                  {displayCaption}
                </p>
                <div
                  className="overflow-hidden rounded-xl border"
                  style={{
                    width: PREVIEW_CSS_PX,
                    height: PREVIEW_CSS_PX,
                    backgroundColor: design.bgTransparent ? "#ffffff" : design.bgColor,
                  }}
                >
                  {previewSrc ? (
                    <img
                      src={previewSrc}
                      alt={`Designed QR for @${username}`}
                      width={PREVIEW_CSS_PX}
                      height={PREVIEW_CSS_PX}
                      className="block h-full w-full"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center">
                      <QrCode className="h-12 w-12 animate-pulse text-muted-foreground" />
                    </div>
                  )}
                </div>
                <div className="flex w-full flex-col gap-2">
                  <div className="grid grid-cols-3 gap-1.5">
                    {FORMATS.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setFormat(f.id)}
                        className={
                          format === f.id
                            ? "rounded-lg bg-brand py-2 text-[10px] font-semibold text-brand-foreground"
                            : "rounded-lg bg-muted py-2 text-[10px] font-medium text-muted-foreground"
                        }
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                  <select
                    className="flex h-9 w-full rounded-lg border border-input bg-background px-2 text-xs"
                    value={resolution}
                    onChange={(e) => setResolution(Number(e.target.value) as Resolution)}
                  >
                    {RESOLUTION_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label} · {o.hint}
                      </option>
                    ))}
                  </select>
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full"
                    disabled={!previewSrc || downloading}
                    onClick={() => void handleDownload()}
                  >
                    <Download className="mr-1 h-3.5 w-3.5" />
                    {downloading ? "Preparing…" : `Download ${format.toUpperCase()}`}
                  </Button>
                  <Button asChild size="sm" className="w-full bg-brand text-brand-foreground hover:bg-brand/90">
                    <Link to="/admin/qr-studio">
                      <Palette className="mr-1 h-3.5 w-3.5" /> Open QR Studio
                    </Link>
                  </Button>
                </div>
              </>
            ) : (
              <div
                className="flex flex-col items-center justify-center gap-4 rounded-xl border border-dashed border-[#083060]/20 bg-[#083060]/[0.03] p-5 text-center"
                style={{ width: PREVIEW_CSS_PX, height: PREVIEW_CSS_PX }}
              >
                <div className="rounded-full bg-[#083060]/10 p-3 text-[#083060]">
                  <Sparkles className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#083060]">
                    {designed.length > 0 ? "Select a QR" : "Design your QR"}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {designed.length > 0
                      ? "Choose a designed code to show on your link page."
                      : "Create a branded QR in QR Studio."}
                  </p>
                </div>
                {designed.length === 0 && (
                  <Button asChild size="sm" className="w-full bg-[#083060] text-white hover:bg-[#0a3d7a]">
                    <Link to="/admin/qr-studio">
                      <Palette className="mr-1.5 h-3.5 w-3.5" /> Open Designer
                    </Link>
                  </Button>
                )}
              </div>
            )
          ) : (
            <div
              className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed p-5 text-center"
              style={{ width: PREVIEW_CSS_PX, height: PREVIEW_CSS_PX }}
            >
              <QrCode className="h-10 w-10 text-muted-foreground" />
              <p className="text-xs text-muted-foreground">QR Studio is not enabled for this account.</p>
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-semibold">Your {BRAND.name} URL</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Share your profile anywhere
            {selected
              ? ". The showcase QR appears on your public link page (desktop)."
              : `. Design a QR to open /${username} instantly.`}
          </p>
          <div className="mt-4 flex gap-2">
            <Input readOnly value={profileUrl} className="font-mono text-xs" />
            <Button variant="outline" onClick={() => void copyUrl()}>
              <Copy className="mr-1 h-3.5 w-3.5" /> Copy
            </Button>
          </div>

          {qrStudioOn && designed.length > 0 && (
            <div className="mt-4 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="overview-qr-select" className="text-xs text-muted-foreground">
                  Showcase QR (link page)
                </Label>
                <select
                  id="overview-qr-select"
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                  value={selectValue}
                  disabled={saveShowcase.isPending}
                  onChange={(e) => saveShowcase.mutate(e.target.value)}
                >
                  <option value="">None — don’t show a designed QR</option>
                  {designed.map((qr) => (
                    <option key={qr.id} value={qr.id}>
                      {qrLabel(qr)}
                    </option>
                  ))}
                </select>
              </div>

              {selectValue ? (
                <div className="space-y-1.5">
                  <Label htmlFor="overview-qr-caption" className="text-xs text-muted-foreground">
                    Text above QR
                  </Label>
                  <Input
                    id="overview-qr-caption"
                    value={captionDraft}
                    maxLength={80}
                    placeholder="e.g. Contact card, WhatsApp, View on mobile"
                    disabled={saveCaption.isPending}
                    onChange={(e) => setCaptionDraft(e.target.value)}
                    onBlur={() => commitCaption()}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") e.currentTarget.blur();
                    }}
                  />
                  <p className="text-xs text-muted-foreground">
                    Shown above the QR on your public page — e.g. Contact card or WhatsApp.
                  </p>
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Pick a showcase QR, or set one from My QR codes with the Showcase button.
                </p>
              )}
            </div>
          )}

          {qrStudioOn && designed.length === 0 && !isLoading && (
            <p className="mt-3 text-xs text-muted-foreground">
              No designed QRs yet.{" "}
              <Link to="/admin/qr-studio" className="font-medium text-foreground underline-offset-2 hover:underline">
                Open QR Studio
              </Link>{" "}
              to create one.
            </p>
          )}
        </div>
      </div>
    </Card>
  );
}
