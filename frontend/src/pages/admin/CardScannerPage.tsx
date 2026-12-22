import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Crop,
  ExternalLink,
  History,
  MessageCircle,
  RefreshCw,
  ScanLine,
  Search,
  Send,
  Trash2,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { usePlatformFeatures } from "@/contexts/PlatformFeaturesContext";
import { useAuth } from "@/contexts/AuthContext";
import { useManageBusiness } from "@/contexts/ManageBusinessContext";
import { PlatformDisabled } from "@/components/admin/PlatformDisabled";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { resolveMediaUrl } from "@/lib/api";
import { cn } from "@/lib/utils";
import { CardUploadZone } from "@/features/card-scanner/components/CardUploadZone";
import { CardLogoSelectDialog } from "@/features/card-scanner/components/CardLogoSelectDialog";
import { ProcessingAnimation } from "@/features/card-scanner/components/ProcessingAnimation";
import {
  REVIEW_FIELDS,
  resolveResumeStep,
  type CardRecord,
  type ExtractedContactData,
  type ScanStep,
} from "@/features/card-scanner/types";
import * as cardApi from "@/features/card-scanner/api";
import { apiErrorMessage, isValidProfileEmail, isValidProfileUsername, slugifyProfileUsername } from "@/features/card-scanner/sanitize-extracted";

export default function CardScannerPage() {
  const { isEnabled } = usePlatformFeatures();
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user && !user.card_scanner_access) {
      navigate("/admin/overview", { replace: true });
    }
  }, [user, navigate]);

  if (!isEnabled("cardScanner")) return <PlatformDisabled feature="Card Scanner" />;
  if (!user?.card_scanner_access) return null;
  return <CardScannerContent />;
}

function statusBadge(status: string) {
  const map: Record<string, string> = {
    uploaded: "bg-slate-100 text-slate-700",
    processing: "bg-blue-50 text-blue-700",
    needs_review: "bg-amber-50 text-amber-800 ring-1 ring-amber-200/60",
    profile_created: "bg-emerald-50 text-emerald-800",
    whatsapp_sent: "bg-emerald-50 text-emerald-800",
    activated: "bg-primary/10 text-primary",
    failed: "bg-red-50 text-red-700",
  };
  return map[status] ?? "bg-muted text-muted-foreground";
}

function formatStatusLabel(status: string) {
  return status.replace(/_/g, " ");
}

function whatsappBadge(status: string) {
  if (status === "sent") return "bg-emerald-50 text-emerald-700";
  if (status === "failed") return "bg-red-50 text-red-700";
  return "bg-slate-100 text-slate-600";
}

function canContinueCard(status: string) {
  return status === "needs_review" || status === "profile_created" || status === "uploaded" || status === "failed";
}

function CardScannerContent() {
  const { cardId: routeCardId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [tab, setTab] = useState<"scan" | "history">(() =>
    location.pathname.includes("/history") ? "history" : "scan",
  );
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  useEffect(() => {
    if (location.pathname.includes("/history")) setTab("history");
    else if (location.pathname.endsWith("/card-scanner")) setTab("scan");
  }, [location.pathname]);

  function switchTab(next: "scan" | "history") {
    setTab(next);
    navigate(next === "history" ? "/admin/card-scanner/history" : "/admin/card-scanner");
  }

  const { data: statsData } = useQuery({
    queryKey: ["card-scanner-stats"],
    queryFn: cardApi.fetchCardScannerStats,
    refetchInterval: 30_000,
  });

  const { data: history = [], refetch: refetchHistory } = useQuery({
    queryKey: ["card-scanner-list", search, statusFilter],
    queryFn: () => cardApi.fetchCards({ q: search || undefined, status: statusFilter || undefined }),
    enabled: tab === "history" || Boolean(routeCardId),
  });

  if (routeCardId) {
    return (
      <CardDetailView
        cardId={routeCardId}
        onBack={() => navigate("/admin/card-scanner/history")}
        onComplete={() => {
          qc.invalidateQueries({ queryKey: ["card-scanner-stats"] });
          qc.invalidateQueries({ queryKey: ["card-scanner-list"] });
        }}
      />
    );
  }

  return (
    <div className="flex flex-col bg-muted/30 md:h-full md:min-h-0">
      <div className="shrink-0 border-b border-[#083060]/06 bg-background px-3 py-3 sm:px-4 sm:py-4 md:px-6 md:py-5">
        <div className="flex flex-col gap-3 sm:gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <h1 className="text-xl font-semibold tracking-tight text-[#083060] sm:text-[26px] dark:text-foreground">
              Visiting Card Scanner
            </h1>
            <p className="mt-1 max-w-xl text-sm leading-relaxed text-[#083060]/55 dark:text-muted-foreground">
              Turn a physical visiting card into a complete LYNQ profile.
            </p>
          </div>
          <Tabs value={tab} onValueChange={(v) => switchTab(v as "scan" | "history")}>
            <TabsList className="h-10 w-full rounded-full bg-[#083060]/[0.06] p-1 sm:w-auto dark:bg-muted">
              <TabsTrigger value="scan" className="flex-1 rounded-full px-4 text-sm sm:flex-none sm:px-5">
                <ScanLine className="mr-1.5 h-4 w-4" />
                Scan
              </TabsTrigger>
              <TabsTrigger value="history" className="flex-1 rounded-full px-4 text-sm sm:flex-none sm:px-5">
                <History className="mr-1.5 h-4 w-4" />
                History
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        {statsData && tab === "scan" && (
          <div className="mt-4 grid grid-cols-2 gap-2 sm:mt-6 sm:gap-3 lg:grid-cols-5">
            {[
              { label: "Cards Scanned", value: statsData.stats.cards_scanned },
              { label: "Profiles Created", value: statsData.stats.profiles_created },
              { label: "Awaiting Review", value: statsData.stats.awaiting_review },
              { label: "WhatsApp Sent", value: statsData.stats.whatsapp_sent },
              { label: "Activated", value: statsData.stats.activated },
            ].map((s) => (
              <Card key={s.label} className="border-[#083060]/08 p-3 shadow-sm sm:p-4">
                <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground sm:text-xs">{s.label}</p>
                <p className="mt-1 text-xl font-semibold text-[#083060] sm:text-2xl dark:text-foreground">{s.value}</p>
              </Card>
            ))}
          </div>
        )}
      </div>

      <div className="p-3 sm:p-4 md:min-h-0 md:flex-1 md:overflow-auto md:p-6">
        {tab === "scan" ? (
          <ScanWorkflow
            recent={statsData?.recent ?? []}
            onComplete={() => {
              qc.invalidateQueries({ queryKey: ["card-scanner-stats"] });
              refetchHistory();
            }}
            onResumeCard={(id) => navigate(`/admin/card-scanner/${id}`)}
          />
        ) : (
          <HistoryPanel
            cards={history}
            search={search}
            statusFilter={statusFilter}
            onSearchChange={setSearch}
            onStatusChange={setStatusFilter}
            onOpen={(id) => navigate(`/admin/card-scanner/${id}`)}
            onDeleted={() => {
              qc.invalidateQueries({ queryKey: ["card-scanner-stats"] });
              qc.invalidateQueries({ queryKey: ["card-scanner-list"] });
            }}
          />
        )}
      </div>
    </div>
  );
}

function ScanWorkflow({
  recent,
  onComplete,
  initialCardId,
  resumeMode = false,
  onResumeCard,
  onBack,
}: {
  recent: { id: string; person_name: string | null; company_name: string | null; status: string; created_at: string }[];
  onComplete: () => void;
  initialCardId?: string;
  resumeMode?: boolean;
  onResumeCard?: (id: string) => void;
  onBack?: () => void;
}) {
  const [cardId, setCardId] = useState<string | null>(initialCardId ?? null);
  const [step, setStep] = useState<ScanStep | "complete">(initialCardId ? "review" : "front");
  const [stepReady, setStepReady] = useState(!resumeMode);
  const [processingIndex, setProcessingIndex] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [profileResult, setProfileResult] = useState<Awaited<ReturnType<typeof cardApi.createProfileFromCard>> | null>(null);
  const [whatsappDone, setWhatsappDone] = useState(false);
  const [whatsappFailed, setWhatsappFailed] = useState(false);
  const profileRepairedRef = useRef(false);

  const { data: card, refetch } = useQuery({
    queryKey: ["card-scanner", cardId],
    queryFn: () => cardApi.fetchCard(cardId!),
    enabled: Boolean(cardId),
  });

  useEffect(() => {
    if (!resumeMode || !card || stepReady) return;
    const resolved = resolveResumeStep(card);
    if (resolved === "complete") {
      setStep("complete");
    } else if (resolved === "send" && card.profile_url) {
      setProfileResult({
        profile_url: card.profile_url,
        username: card.profile_username ?? "",
        email: "",
        temporary_password: null,
        activation_url: card.profile_url,
        card,
      });
      setWhatsappDone(card.whatsapp_status === "sent");
      setStep("send");
    } else {
      setStep(resolved);
    }
    setStepReady(true);
  }, [card, resumeMode, stepReady]);

  useEffect(() => {
    if (!card?.generated_user_id || !card.profile_url || profileRepairedRef.current) return;
    if (!["profile_created", "whatsapp_sent", "activated"].includes(card.status)) return;
    profileRepairedRef.current = true;
    void cardApi.repairCardProfile(card.id).then(() => refetch()).catch(() => {
      profileRepairedRef.current = false;
    });
  }, [card?.id, card?.generated_user_id, card?.profile_url, card?.status, refetch]);

  const frontImage = card?.images.find((i) => i.side === "front");
  const backImage = card?.images.find((i) => i.side === "back");

  async function ensureCard() {
    if (cardId) return cardId;
    const id = await cardApi.createCardSession();
    setCardId(id);
    return id;
  }

  async function handleUpload(side: "front" | "back", file: File) {
    setUploading(true);
    try {
      const id = await ensureCard();
      await cardApi.uploadCardImage(id, side, file);
      await refetch();
      if (side === "front") setStep("back");
      toast.success(`${side === "front" ? "Front" : "Back"} uploaded`);
    } catch (err) {
      toast.error((err as { response?: { data?: { error?: string } } }).response?.data?.error ?? "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  async function startProcessing() {
    if (!cardId || !frontImage) {
      toast.error("Upload the front of the card first");
      return;
    }
    setStep("processing");
    setProcessingIndex(0);
    const timers = [
      window.setTimeout(() => setProcessingIndex(1), 1200),
      window.setTimeout(() => setProcessingIndex(2), 2800),
    ];
    try {
      await cardApi.processCard(cardId);
      timers.forEach(clearTimeout);
      setStep("review");
      await refetch();
    } catch (err) {
      timers.forEach(clearTimeout);
      toast.error((err as { response?: { data?: { error?: string } } }).response?.data?.error ?? "Processing failed");
      setStep("front");
    }
  }

  function resetScan() {
    if (resumeMode) return;
    setCardId(null);
    setStep("front");
    setStepReady(true);
    setProfileResult(null);
    setWhatsappDone(false);
    setWhatsappFailed(false);
    onComplete();
  }

  const mobileSteps: { id: ScanStep | "complete"; label: string }[] = [
    { id: "front", label: "Front" },
    { id: "back", label: "Back" },
    { id: "processing", label: "Process" },
    { id: "review", label: "Review" },
    { id: "send", label: "Send" },
  ];
  const activeStepIndex = mobileSteps.findIndex((s) => s.id === step);

  if (resumeMode && cardId && !stepReady) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {resumeMode && card && step !== "complete" && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-100">
          <span className="font-semibold">Continuing saved scan</span>
          {" — "}
          Review, create profile, or send WhatsApp without re-scanning this card.
        </div>
      )}

      {!resumeMode && (
      <div className="flex flex-nowrap gap-2 overflow-x-auto scroll-smooth pb-1 md:hidden [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {mobileSteps.map((s, i) => (
          <Badge
            key={s.id}
            variant={step === s.id ? "default" : i < activeStepIndex ? "secondary" : "outline"}
            className="shrink-0"
          >
            {i + 1}. {s.label}
          </Badge>
        ))}
      </div>
      )}

      {(step === "front" || step === "back") && (
        <Card className="border-[#083060]/08 p-4 shadow-sm sm:p-5 md:p-8">
          <div className="mb-4 rounded-xl bg-[#083060]/[0.04] px-3 py-2.5 text-sm text-[#083060]/70 sm:mb-6 sm:px-4 sm:py-3 dark:text-muted-foreground">
            <span className="font-semibold text-[#083060] dark:text-foreground">
              {step === "front" ? "Step 1 — Front" : "Step 2 — Back"}
            </span>
            {" — "}
            {step === "front"
              ? "Photograph or upload the front of the visiting card."
              : "Add the back if it has extra contact details, or skip to continue."}
          </div>

          {step === "back" && frontImage && (
            <div className="mb-4 lg:hidden">
              <p className="mb-2 text-xs font-medium text-muted-foreground">Front uploaded</p>
              <div className="overflow-hidden rounded-xl border bg-white p-2">
                <img
                  src={resolveMediaUrl(frontImage.original_url)}
                  alt="Front of card"
                  className="mx-auto max-h-32 object-contain"
                />
              </div>
            </div>
          )}

          <div className="grid items-stretch gap-4 sm:gap-6 lg:grid-cols-2">
            <div className={cn(step === "back" && "hidden lg:block")}>
              <CardUploadZone
                label="Front of Visiting Card"
                side="front"
                imageUrl={frontImage?.original_url}
                onUpload={(f) => handleUpload("front", f)}
                uploading={uploading}
              />
            </div>
            <div className={cn(step === "front" && "hidden lg:block")}>
              <CardUploadZone
                label="Back of Visiting Card"
                side="back"
                optional
                imageUrl={backImage?.original_url}
                onUpload={(f) => handleUpload("back", f)}
                onSkip={() => void startProcessing()}
                uploading={uploading}
              />
            </div>
          </div>
          <div className="mt-6 flex flex-col gap-3 sm:mt-8 sm:flex-row sm:flex-wrap sm:justify-end">
            {card?.status === "failed" && (
              <p className="text-sm text-red-600 sm:mr-auto">
                Processing failed{card.error_message ? `: ${card.error_message}` : ""}. You can retry without re-uploading.
              </p>
            )}
            {step === "back" && (
              <Button
                variant="outline"
                className="w-full sm:w-auto lg:hidden"
                onClick={() => void startProcessing()}
                disabled={!frontImage || uploading}
              >
                Skip back & process
              </Button>
            )}
            <Button
              size="lg"
              className="w-full sm:min-w-[180px] sm:w-auto"
              disabled={!frontImage || uploading}
              onClick={() => void startProcessing()}
            >
              <ScanLine className="mr-2 h-4 w-4" />
              {card?.extracted?.data ? "Re-process card" : "Process card"}
            </Button>
          </div>
        </Card>
      )}

      {step === "complete" && card && (
        <CompletedCardSummary card={card} onRefresh={() => void refetch()} />
      )}

      {step === "processing" && (
        <Card className="border-[#083060]/08 p-6 shadow-sm">
          <ProcessingAnimation activeIndex={processingIndex} />
        </Card>
      )}

      {step === "review" && card && (
        <ReviewStep
          card={card}
          onSaved={async () => {
            await refetch();
          }}
          onCreateProfile={async ({ username, email }) => {
            if (!cardId) return;
            try {
              const result = await cardApi.createProfileFromCard(cardId, { username, email });
              setProfileResult(result);
              setStep("send");
              onComplete();
              toast.success("Profile created");
            } catch (err) {
              toast.error(apiErrorMessage(err, "Profile creation failed"));
              throw err;
            }
          }}
        />
      )}

      {step === "send" && profileResult && (
        <Card className="border-[#083060]/08 p-4 shadow-sm sm:p-6 md:p-8">
          <h2 className="text-lg font-semibold text-[#083060] dark:text-foreground">Profile ready</h2>
          <div className="mt-6 space-y-3">
            <StatusRow ok label="Profile Created" />
            <StatusRow ok label="Credentials Generated" />
            <StatusRow ok={whatsappDone} fail={whatsappFailed} label={whatsappFailed ? "WhatsApp Failed" : "WhatsApp Sent"} />
          </div>
          <div className="mt-6 rounded-xl border bg-muted/30 p-4 text-sm">
            <p className="break-all font-medium">{profileResult.profile_url}</p>
            {profileResult.temporary_password && (
              <p className="mt-2 text-muted-foreground">Temporary password generated — included in WhatsApp message flow.</p>
            )}
          </div>
          <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:gap-3">
            {!whatsappDone && (
              <Button
                size="lg"
                className="w-full sm:w-auto"
                onClick={async () => {
                  if (!cardId) return;
                  try {
                    const res = await cardApi.sendWhatsApp(cardId);
                    if (res.wa_url) window.open(res.wa_url, "_blank");
                    if (res.delivery.status === "sent" || res.delivery.status === "pending_manual") {
                      await cardApi.confirmWhatsAppSent(cardId);
                      setWhatsappDone(true);
                    } else {
                      setWhatsappFailed(true);
                    }
                  } catch {
                    setWhatsappFailed(true);
                  }
                }}
              >
                <Send className="mr-2 h-4 w-4" />
                Send via WhatsApp
              </Button>
            )}
            {whatsappFailed && cardId && (
              <Button variant="outline" className="w-full sm:w-auto" onClick={async () => {
                try {
                  const res = await cardApi.sendWhatsApp(cardId);
                  if (res.wa_url) window.open(res.wa_url, "_blank");
                  await cardApi.confirmWhatsAppSent(cardId);
                  setWhatsappDone(true);
                  setWhatsappFailed(false);
                } catch {
                  toast.error("Retry failed");
                }
              }}>
                <RefreshCw className="mr-2 h-4 w-4" />
                Retry WhatsApp
              </Button>
            )}
            <Button variant="outline" className="w-full sm:w-auto" asChild>
              <a href={profileResult.profile_url} target="_blank" rel="noreferrer">
                <ExternalLink className="mr-2 h-4 w-4" />
                Open profile
              </a>
            </Button>
            {cardId && (
              <Button
                variant="outline"
                className="w-full sm:w-auto"
                onClick={async () => {
                  await cardApi.repairCardProfile(cardId);
                  toast.success("Profile layout repaired");
                }}
              >
                <RefreshCw className="mr-2 h-4 w-4" />
                Fix profile links
              </Button>
            )}
            <Button variant="ghost" className="w-full sm:w-auto" onClick={resumeMode ? onBack : resetScan}>
              {resumeMode ? "Back to history" : "Scan another card"}
            </Button>
          </div>
        </Card>
      )}

      {!resumeMode && recent.length > 0 && step === "front" && (
        <Card className="border-[#083060]/08 p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-[#083060] dark:text-foreground">Recent cards</h3>
          <p className="mt-1 text-xs text-muted-foreground">Continue a pending scan without re-processing.</p>
          <ul className="mt-3 divide-y">
            {recent.map((r) => (
              <li key={r.id}>
                <button
                  type="button"
                  onClick={() => onResumeCard?.(r.id)}
                  className="flex w-full flex-col gap-2 py-3 text-left text-sm hover:bg-muted/30 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="font-medium">{r.person_name ?? "Processing…"}</p>
                    <p className="truncate text-muted-foreground">{r.company_name ?? "—"}</p>
                  </div>
                  <Badge className={cn("w-fit shrink-0", statusBadge(r.status))}>{r.status.replace(/_/g, " ")}</Badge>
                </button>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}

function StatusRow({ ok, fail, label }: { ok?: boolean; fail?: boolean; label: string }) {
  return (
    <div className="flex items-center gap-2 text-sm font-medium">
      {fail ? <XCircle className="h-5 w-5 text-red-500" /> : ok ? <CheckCircle2 className="h-5 w-5 text-emerald-600" /> : <span className="h-5 w-5 rounded-full border-2 border-muted" />}
      {label} {ok && !fail ? "✓" : ""}
    </div>
  );
}

function ReviewStep({
  card,
  onSaved,
  onCreateProfile,
}: {
  card: CardRecord;
  onSaved: () => Promise<void>;
  onCreateProfile: (opts: { username: string; email: string }) => Promise<void>;
}) {
  const [form, setForm] = useState<ExtractedContactData>(card.extracted?.data ?? {});
  const [profileUsername, setProfileUsername] = useState("");
  const [usernameTouched, setUsernameTouched] = useState(false);
  const [previewSide, setPreviewSide] = useState<"front" | "back">("front");
  const [saving, setSaving] = useState(false);
  const [creating, setCreating] = useState(false);
  const [duplicates, setDuplicates] = useState<Awaited<ReturnType<typeof cardApi.fetchDuplicates>>>([]);
  const [logoCropOpen, setLogoCropOpen] = useState(false);
  const [logoCropSide, setLogoCropSide] = useState<"front" | "back">("front");

  useEffect(() => {
    setForm(card.extracted?.data ?? {});
    setUsernameTouched(false);
  }, [card]);

  useEffect(() => {
    if (usernameTouched) return;
    const suggested = slugifyProfileUsername(form.full_name ?? form.company_name ?? "");
    if (suggested && suggested !== "profile") {
      setProfileUsername(suggested);
    }
  }, [form.full_name, form.company_name, usernameTouched]);

  useEffect(() => {
    void cardApi.fetchDuplicates(card.id).then(setDuplicates);
  }, [card.id]);

  const previewImage = card.images.find((i) => i.side === previewSide);
  const previewUrl = resolveMediaUrl(previewImage?.processed_url ?? previewImage?.original_url);
  const logoCropUrl = resolveMediaUrl(
    card.images.find((i) => i.side === logoCropSide)?.processed_url
      ?? card.images.find((i) => i.side === logoCropSide)?.original_url,
  );
  const selectedLogo = card.logos.find((l) => l.is_selected) ?? card.logos[0];
  const logoUrl = resolveMediaUrl(selectedLogo?.cleaned_url ?? selectedLogo?.original_url);

  const confidence = card.extracted?.confidence ?? {};
  const conflicts = card.extracted?.conflicts ?? [];
  const profileEmail = (form.email ?? "").trim();
  const profileReady =
    Boolean(form.full_name?.trim() || form.company_name?.trim()) &&
    isValidProfileEmail(profileEmail) &&
    isValidProfileUsername(profileUsername);

  async function saveFields() {
    setSaving(true);
    try {
      await cardApi.updateExtracted(card.id, form);
      await onSaved();
      toast.success("Saved");
    } catch (err) {
      toast.error(apiErrorMessage(err, "Save failed"));
      throw err;
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2 lg:gap-6">
      <Card className="border-[#083060]/08 p-4 shadow-sm sm:p-5">
        <div className="mb-4 flex gap-2">
          {(["front", "back"] as const).map((side) => (
            <Button
              key={side}
              type="button"
              size="sm"
              variant={previewSide === side ? "default" : "outline"}
              onClick={() => setPreviewSide(side)}
              disabled={!card.images.some((i) => i.side === side)}
            >
              {side === "front" ? "Front" : "Back"}
            </Button>
          ))}
        </div>
        {previewUrl ? (
          <div className="overflow-hidden rounded-xl border bg-white">
            <img src={previewUrl} alt="Card preview" className="w-full object-contain" />
          </div>
        ) : (
          <div className="flex h-48 items-center justify-center rounded-xl bg-muted text-sm text-muted-foreground">No preview</div>
        )}

        {duplicates.length > 0 && (
          <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm dark:border-amber-900 dark:bg-amber-950/30">
            <p className="font-semibold text-amber-900 dark:text-amber-200">Possible existing profile found</p>
            <ul className="mt-2 space-y-2">
              {duplicates.map((d) => (
                <li key={d.user_id} className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <span className="min-w-0 text-sm">
                    {d.display_name ?? d.username} · {d.match_reason}
                  </span>
                  <Button size="sm" variant="outline" className="w-full sm:w-auto" asChild>
                    <Link to={`/${d.username}`} target="_blank">View</Link>
                  </Button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Card>

      <Card className="border-[#083060]/08 p-4 shadow-sm sm:p-5">
        <h2 className="text-lg font-semibold text-[#083060] dark:text-foreground">Review extracted information</h2>
        <p className="mt-1 text-sm text-muted-foreground">Verify fields before creating the LYNQ profile.</p>

        <div className="mt-4 space-y-4 rounded-xl border border-[#083060]/10 bg-[#083060]/[0.03] p-3 sm:mt-6 sm:p-4">
          <div>
            <p className="text-sm font-semibold text-[#083060] dark:text-foreground">LYNQ profile login</p>
            <p className="mt-1 text-xs text-muted-foreground">Username and email are required to create the profile.</p>
          </div>
          <div>
            <Label htmlFor="profile-username">
              Username <span className="text-red-500">*</span>
            </Label>
            <Input
              id="profile-username"
              value={profileUsername}
              placeholder="e.g. jigar-rawal"
              className="mt-1.5"
              onChange={(e) => {
                setUsernameTouched(true);
                setProfileUsername(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""));
              }}
            />
            <p className="mt-1 text-xs text-muted-foreground">Profile URL: ly-nq.it/{profileUsername || "username"}</p>
          </div>
          <div>
            <Label htmlFor="profile-email">
              Email <span className="text-red-500">*</span>
            </Label>
            <Input
              id="profile-email"
              type="email"
              value={form.email ?? ""}
              placeholder="name@company.com"
              className="mt-1.5"
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
            />
            {!profileEmail && (
              <p className="mt-1 text-xs text-amber-600">Enter an email if it was not detected on the card.</p>
            )}
          </div>
        </div>

        <div className="mt-4 max-h-none space-y-4 overflow-y-auto pr-1 sm:mt-6 md:max-h-[50vh]">
          {REVIEW_FIELDS.filter(({ key }) => key !== "email").map(({ key, label }) => {
            const conf = confidence[key];
            const conflict = conflicts.find((c) => c.field === key);
            const value = (form[key] as string | null | undefined) ?? "";
            const isMultiline = key === "additional_text" || key === "company_description" || key === "address";
            return (
              <div key={key}>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <Label htmlFor={key}>{label}</Label>
                  {conf === "low" && (
                    <span className="text-xs text-amber-600">⚠ Needs review</span>
                  )}
                  {conf === "medium" && (
                    <span className="text-xs text-muted-foreground">Medium confidence</span>
                  )}
                  {conf === "high" && (
                    <span className="text-xs text-emerald-600">High confidence</span>
                  )}
                </div>
                {conflict && (
                  <p className="mb-1 text-xs text-amber-700">
                    QR: {conflict.qr_value} · OCR: {conflict.ocr_value}
                  </p>
                )}
                {isMultiline ? (
                  <textarea
                    id={key}
                    rows={key === "additional_text" ? 4 : 3}
                    value={value}
                    className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
                  />
                ) : (
                  <Input
                    id={key}
                    value={value}
                    onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
                  />
                )}
              </div>
            );
          })}

          {(form.additional_contacts?.length ?? 0) > 0 && (
            <div className="rounded-xl border border-[#083060]/10 bg-white p-3">
              <p className="text-sm font-semibold text-[#083060] dark:text-foreground">Additional people on card</p>
              <ul className="mt-2 space-y-2 text-sm text-muted-foreground">
                {form.additional_contacts!.map((c, i) => (
                  <li key={i}>
                    {[c.full_name, c.designation, c.mobile, c.office_phone, c.email].filter(Boolean).join(" · ")}
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-xs text-muted-foreground">Edit details in “Other contacts / notes” above if needed.</p>
            </div>
          )}

          <div>
            <Label>Logo</Label>
            <div className="mt-2 space-y-3">
              {logoUrl && (
                <div className="flex h-20 w-20 items-center justify-center rounded-lg border bg-white p-2">
                  <img src={logoUrl} alt="Selected logo" className="max-h-full max-w-full object-contain" />
                </div>
              )}

              {card.logos.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {card.logos.map((logo) => {
                    const thumb = resolveMediaUrl(logo.cleaned_url ?? logo.original_url);
                    return (
                      <button
                        key={logo.id}
                        type="button"
                        title={logo.label ?? "Logo"}
                        onClick={() => void cardApi.selectLogo(card.id, logo.id).then(onSaved)}
                        className={cn(
                          "flex h-14 w-14 items-center justify-center rounded-lg border-2 bg-white p-1 transition-colors",
                          logo.is_selected ? "border-primary ring-2 ring-primary/20" : "border-muted hover:border-primary/40",
                        )}
                      >
                        {thumb ? (
                          <img src={thumb} alt={logo.label ?? "Logo"} className="max-h-full max-w-full object-contain" />
                        ) : (
                          <span className="text-[10px] text-muted-foreground">{logo.label ?? "Logo"}</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={!previewUrl}
                  onClick={() => {
                    setLogoCropSide(previewSide);
                    setLogoCropOpen(true);
                  }}
                >
                  <Crop className="mr-1.5 h-4 w-4" />
                  Select from card
                </Button>
                <label className="inline-flex cursor-pointer items-center rounded-md border border-input bg-background px-3 py-1.5 text-sm font-medium shadow-sm hover:bg-accent">
                  Upload logo
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void cardApi.uploadCustomLogo(card.id, f).then(onSaved);
                    }}
                  />
                </label>
              </div>
              <p className="text-xs text-muted-foreground">
                Pick a region on the {previewSide} card preview, or choose a detected logo above.
              </p>
            </div>
          </div>
        </div>

        <div className="sticky bottom-0 -mx-4 mt-6 flex flex-col gap-2 border-t bg-background/95 px-4 py-4 backdrop-blur supports-[backdrop-filter]:bg-background/80 sm:static sm:mx-0 sm:flex-row sm:flex-wrap sm:gap-3 sm:border-0 sm:bg-transparent sm:p-0 sm:pt-4">
          <Button variant="outline" className="w-full sm:w-auto" disabled={saving} onClick={() => void saveFields()}>
            Save changes
          </Button>
          <Button
            size="lg"
            className="w-full sm:w-auto"
            disabled={creating || !profileReady}
            onClick={async () => {
              setCreating(true);
              try {
                await saveFields();
                await onCreateProfile({ username: profileUsername.trim().toLowerCase(), email: profileEmail });
              } catch {
                // Errors are surfaced in saveFields / onCreateProfile
              } finally {
                setCreating(false);
              }
            }}
          >
            <CreditCard className="mr-2 h-4 w-4" />
            Create LYNQ profile
          </Button>
        </div>
      </Card>

      <CardLogoSelectDialog
        open={logoCropOpen}
        imageSrc={logoCropUrl ?? null}
        onClose={() => setLogoCropOpen(false)}
        onComplete={async (bbox) => {
          await cardApi.cropLogoFromCard(card.id, { side: logoCropSide, ...bbox });
          await onSaved();
          toast.success("Logo selected from card");
        }}
      />
    </div>
  );
}

function HistoryPanel({
  cards,
  search,
  statusFilter,
  onSearchChange,
  onStatusChange,
  onOpen,
  onDeleted,
}: {
  cards: { id: string; person_name: string | null; company_name: string | null; status: string; profile_url: string | null; whatsapp_status: string; created_at: string }[];
  search: string;
  statusFilter: string;
  onSearchChange: (v: string) => void;
  onStatusChange: (v: string) => void;
  onOpen: (id: string) => void;
  onDeleted: () => void;
}) {
  const [deleteTarget, setDeleteTarget] = useState<(typeof cards)[number] | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await cardApi.deleteCard(deleteTarget.id);
      toast.success("Scanned card deleted");
      setDeleteTarget(null);
      onDeleted();
    } catch (err) {
      toast.error(apiErrorMessage(err, "Could not delete this card"));
    } finally {
      setDeleting(false);
    }
  }

  function deleteLabel(card: (typeof cards)[number]) {
    const name = card.person_name?.trim() || card.company_name?.trim();
    return name ? `"${name}"` : "this scanned card";
  }

  return (
    <>
    <Card className="border-[#083060]/08 overflow-hidden shadow-sm">
      <div className="flex flex-col gap-3 border-b p-3 sm:flex-row sm:items-center sm:p-4">
        <div className="relative min-w-0 flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder="Search name, company, phone, email…"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </div>
        <select
          className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm sm:w-auto"
          value={statusFilter}
          onChange={(e) => onStatusChange(e.target.value)}
        >
          <option value="">All statuses</option>
          <option value="needs_review">Needs review</option>
          <option value="profile_created">Profile created</option>
          <option value="whatsapp_sent">WhatsApp sent</option>
          <option value="failed">Failed</option>
        </select>
      </div>

      <div className="divide-y md:hidden">
        {cards.map((c) => (
          <div key={c.id} className="flex flex-col gap-3 p-4">
            <div className="flex items-start justify-between gap-3">
              <button
                type="button"
                onClick={() => onOpen(c.id)}
                className="min-w-0 flex-1 text-left"
              >
                <p className="font-medium">{c.person_name ?? "—"}</p>
                <p className="truncate text-sm text-muted-foreground">{c.company_name ?? "—"}</p>
              </button>
              <Badge
                className={cn(
                  "shrink-0 rounded-full border-0 px-2.5 py-0.5 text-[11px] font-medium capitalize",
                  statusBadge(c.status),
                )}
              >
                {formatStatusLabel(c.status)}
              </Badge>
            </div>
            <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
              <span className="tabular-nums">{new Date(c.created_at).toLocaleDateString()}</span>
              <Badge
                variant="secondary"
                className={cn(
                  "rounded-full border-0 px-2 py-0.5 text-[10px] font-medium capitalize",
                  whatsappBadge(c.whatsapp_status),
                )}
              >
                WhatsApp: {c.whatsapp_status}
              </Badge>
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" className="flex-1" onClick={() => onOpen(c.id)}>
                {canContinueCard(c.status) ? "Continue" : "View"}
              </Button>
              <Button
                type="button"
                size="icon"
                variant="outline"
                className="shrink-0 text-destructive hover:bg-destructive/5 hover:text-destructive"
                aria-label="Delete"
                onClick={() => setDeleteTarget(c)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
        ))}
        {cards.length === 0 && (
          <p className="px-4 py-12 text-center text-muted-foreground">No scanned cards yet.</p>
        )}
      </div>

      <div className="hidden md:block">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] table-fixed text-sm">
            <thead>
              <tr className="border-b bg-[#083060]/[0.04] text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                <th className="w-[22%] px-4 py-3 font-semibold">Person</th>
                <th className="w-[24%] px-4 py-3 font-semibold">Company</th>
                <th className="w-[11%] px-4 py-3 font-semibold">Date</th>
                <th className="w-[15%] px-4 py-3 font-semibold">Status</th>
                <th className="w-[12%] px-4 py-3 font-semibold">WhatsApp</th>
                <th className="w-[16%] px-4 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {cards.map((c) => (
                <tr key={c.id} className="transition-colors hover:bg-muted/30">
                  <td className="px-4 py-3.5">
                    <p className="truncate font-medium text-foreground">{c.person_name ?? "—"}</p>
                  </td>
                  <td className="px-4 py-3.5">
                    <p className="truncate text-muted-foreground">{c.company_name ?? "—"}</p>
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap tabular-nums text-muted-foreground">
                    {new Date(c.created_at).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3.5">
                    <Badge
                      className={cn(
                        "inline-flex max-w-full items-center truncate rounded-full border-0 px-2.5 py-0.5 text-[11px] font-medium capitalize",
                        statusBadge(c.status),
                      )}
                    >
                      {formatStatusLabel(c.status)}
                    </Badge>
                  </td>
                  <td className="px-4 py-3.5">
                    <Badge
                      variant="secondary"
                      className={cn(
                        "inline-flex rounded-full border-0 px-2.5 py-0.5 text-[11px] font-medium capitalize",
                        whatsappBadge(c.whatsapp_status),
                      )}
                    >
                      {c.whatsapp_status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center justify-end gap-1.5">
                      <Button size="sm" variant="outline" className="h-8 px-3" onClick={() => onOpen(c.id)}>
                        {canContinueCard(c.status) ? "Continue" : "View"}
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 shrink-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        aria-label={`Delete ${c.person_name ?? c.company_name ?? "scanned card"}`}
                        onClick={() => setDeleteTarget(c)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
              {cards.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-14 text-center text-muted-foreground">
                    No scanned cards yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </Card>

    <Dialog open={Boolean(deleteTarget)} onOpenChange={(open) => !open && !deleting && setDeleteTarget(null)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Delete scanned card?</DialogTitle>
          <DialogDescription>
            {deleteTarget && (
              <>
                This will permanently remove {deleteLabel(deleteTarget)} from your scan history.
                {deleteTarget.profile_url ? " The LYNQ profile created from this card will not be deleted." : null}
              </>
            )}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" onClick={() => setDeleteTarget(null)} disabled={deleting}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={confirmDelete} disabled={deleting}>
            {deleting ? "Deleting…" : "Delete"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    </>
  );
}

function CompletedCardSummary({ card, onRefresh }: { card: CardRecord; onRefresh: () => void }) {
  const navigate = useNavigate();
  const { startManage } = useManageBusiness();
  const front = card.images.find((i) => i.side === "front");
  const back = card.images.find((i) => i.side === "back");

  function openEditProfile() {
    if (!card.generated_user_id || !card.profile_username) return;
    startManage({
      business_user_id: card.generated_user_id,
      username: card.profile_username,
      display_name: card.person_name ?? card.company_name,
    });
    navigate("/admin/links");
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold">{card.person_name ?? "Scanned card"}</h2>
          <p className="text-muted-foreground">{card.company_name}</p>
        </div>
        <Badge className={statusBadge(card.status)}>{card.status.replace(/_/g, " ")}</Badge>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="border-[#083060]/08 p-4 shadow-sm">
          <h3 className="mb-3 font-semibold">Original card</h3>
          <div className="grid grid-cols-2 gap-3">
            {front && (
              <img
                src={resolveMediaUrl(front.processed_url ?? front.original_url)}
                alt="Front"
                className="rounded-lg border"
              />
            )}
            {back && (
              <img
                src={resolveMediaUrl(back.processed_url ?? back.original_url)}
                alt="Back"
                className="rounded-lg border"
              />
            )}
          </div>
        </Card>
        <Card className="border-[#083060]/08 p-4 shadow-sm">
          <h3 className="mb-3 font-semibold">LYNQ profile</h3>
          {card.profile_url ? (
            <div className="space-y-2 text-sm">
              <a href={card.profile_url} className="text-primary hover:underline" target="_blank" rel="noreferrer">
                {card.profile_url}
              </a>
              <div className="flex flex-wrap gap-2 pt-2">
                <Button size="sm" asChild>
                  <a href={card.profile_url} target="_blank" rel="noreferrer">Open profile</a>
                </Button>
                {card.generated_user_id && card.profile_username && (
                  <Button size="sm" variant="outline" onClick={openEditProfile}>
                    Edit profile
                  </Button>
                )}
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Profile not created yet.</p>
          )}
        </Card>
      </div>

      {card.profile_url && (
        <Card className="border-[#083060]/08 p-4 shadow-sm">
          <h3 className="mb-3 font-semibold">Actions</h3>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              onClick={async () => {
                const res = await cardApi.sendWhatsApp(card.id);
                if (res.wa_url) window.open(res.wa_url, "_blank");
                await cardApi.confirmWhatsAppSent(card.id);
                onRefresh();
              }}
            >
              <MessageCircle className="mr-1.5 h-4 w-4" />
              {card.whatsapp_status === "sent" ? "Resend WhatsApp" : "Send WhatsApp"}
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={async () => {
                await cardApi.repairCardProfile(card.id);
                toast.success("Profile layout repaired");
                onRefresh();
              }}
            >
              <RefreshCw className="mr-1.5 h-4 w-4" />
              Fix profile links
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={async () => {
                const creds = await cardApi.regenerateCredentials(card.id);
                toast.success(`New password: ${creds.temporary_password}`);
              }}
            >
              Regenerate credentials
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}

function CardDetailView({
  cardId,
  onBack,
  onComplete,
}: {
  cardId: string;
  onBack: () => void;
  onComplete: () => void;
}) {
  return (
    <div className="flex flex-col bg-muted/30 md:h-full md:min-h-0">
      <div className="shrink-0 border-b border-[#083060]/06 bg-background px-3 py-3 sm:px-4 sm:py-4 md:px-6">
        <Button variant="ghost" size="sm" onClick={onBack}>
          <ArrowLeft className="mr-1.5 h-4 w-4" />
          Back to history
        </Button>
      </div>
      <div className="p-3 sm:p-4 md:min-h-0 md:flex-1 md:overflow-auto md:p-6">
        <ScanWorkflow
          initialCardId={cardId}
          resumeMode
          recent={[]}
          onComplete={onComplete}
          onBack={onBack}
        />
      </div>
    </div>
  );
}
