import { Link as RouterLink } from "react-router-dom";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { LinkCardPanel, LinkCardToolIcon } from "@/components/admin/links/LinkCardPanel";
import { api, uploadFile, resolveMediaUrl, type Link } from "@/lib/api";
import { slugifyLinkTitle, getLinkDestination, finalizeAnyLinkUrl } from "@/lib/link-url-utils";
import { normalizeLinkUrl } from "@/lib/contact-urls";
import { isWhatsAppUrl, syncWhatsAppFieldsFromUrl } from "@/lib/whatsapp-link";
import { isPhoneUrl, syncPhoneFieldsFromUrl } from "@/lib/phone-link";
import { isGoogleMapsUrl, type MapsDisplay } from "@/lib/maps-link";
import { WhatsAppMessageFields } from "@/components/admin/links/WhatsAppMessageFields";
import { fromDatetimeLocalValue, toDatetimeLocalValue } from "@/lib/datetime-local";
import { isLinkPubliclyVisible, linkScheduleStatus, inferScheduleMode, WEEKDAY_LABELS, SCHEDULE_PRESETS, fromTimeInputValue, toTimeInputValue, formatWeeklySummary, type ScheduleMode } from "@/lib/link-visibility";
import { toast } from "sonner";
import {
  BarChart3,
  Calendar,
  Copy,
  GripVertical,
  Image as ImageIcon,
  LayoutGrid,
  MapPin,
  Pencil,
  Share2,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { SocialIcon } from "@/components/SocialIcon";

type PanelId = "layout" | "thumbnail" | "maps" | "schedule" | "insights" | "share" | "delete";

type Props = {
  link: Link;
  username: string | null;
  onUpdate: (id: string, patch: Partial<Link>) => void;
  onDelete: () => void;
  onDuplicate: () => void;
};

export function InlineLinkCard({ link, username, onUpdate, onDelete, onDuplicate }: Props) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: link.id });
  const style: CSSProperties = {
    transform: CSS.Translate.toString(transform),
    transition: isDragging ? undefined : transition,
    opacity: isDragging ? 0.85 : 1,
    zIndex: isDragging ? 40 : undefined,
    position: "relative",
  };

  const [title, setTitle] = useState(link.title);
  const [url, setUrl] = useState(link.url);
  const [slug, setSlug] = useState(link.slug ?? "");
  const [thumbnail, setThumbnail] = useState(link.thumbnail ?? "");
  const [thumbnailFit, setThumbnailFit] = useState<"cover" | "contain">(
    link.thumbnail_fit === "cover" ? "cover" : "contain",
  );
  const [mapsDisplay, setMapsDisplay] = useState<MapsDisplay>(
    link.maps_display === "button" ? "button" : "embed",
  );
  const [scheduledAt, setScheduledAt] = useState("");
  const [scheduledEndAt, setScheduledEndAt] = useState("");
  const [scheduleMode, setScheduleMode] = useState<ScheduleMode>("off");
  const [weeklyDays, setWeeklyDays] = useState<number[]>([]);
  const [dailyStart, setDailyStart] = useState("");
  const [dailyEnd, setDailyEnd] = useState("");
  const [useWhatsappMessage, setUseWhatsappMessage] = useState(false);
  const [whatsappMessage, setWhatsappMessage] = useState("");
  const [panel, setPanel] = useState<PanelId | null>(null);
  const [uploadingThumb, setUploadingThumb] = useState(false);
  const [saving, setSaving] = useState(false);
  const titleInputRef = useRef<HTMLInputElement>(null);
  const urlInputRef = useRef<HTMLInputElement>(null);
  const editAreaRef = useRef<HTMLDivElement>(null);
  const [editing, setEditing] = useState(false);

  function handleEditFocus() {
    setEditing(true);
  }

  function handleEditBlur(e: React.FocusEvent) {
    const next = e.relatedTarget as Node | null;
    if (editAreaRef.current?.contains(next)) return;
    setEditing(false);
  }

  function focusTitle() {
    setEditing(true);
    titleInputRef.current?.focus();
  }

  function applyLinkToForm(l: Link) {
    setTitle(l.title);
    if (isPhoneUrl(l.url)) {
      setUrl(syncPhoneFieldsFromUrl(l.url));
      setWhatsappMessage("");
      setUseWhatsappMessage(false);
    } else if (isWhatsAppUrl(l.url)) {
      const wa = syncWhatsAppFieldsFromUrl(l.url);
      setUrl(wa.pathInput);
      setWhatsappMessage(wa.message);
      setUseWhatsappMessage(wa.useMessage);
    } else {
      setUrl(normalizeLinkUrl(l.url));
      setWhatsappMessage("");
      setUseWhatsappMessage(false);
    }
  }

  function cancelEdits() {
    applyLinkToForm(link);
    setEditing(false);
  }

  useEffect(() => {
    applyLinkToForm(link);
    setSlug(link.slug ?? "");
    setThumbnail(link.thumbnail ?? "");
    setThumbnailFit(link.thumbnail_fit === "cover" ? "cover" : "contain");
    setMapsDisplay(link.maps_display === "button" ? "button" : "embed");
    setScheduledAt(toDatetimeLocalValue(link.scheduled_at));
    setScheduledEndAt(toDatetimeLocalValue(link.scheduled_end_at));
    setScheduleMode(inferScheduleMode(link));
    setWeeklyDays(link.schedule_weekdays ?? []);
    setDailyStart(toTimeInputValue(link.schedule_daily_start));
    setDailyEnd(toTimeInputValue(link.schedule_daily_end));
  }, [link]);

  const publicPath = username && link.slug ? `/${username}/${link.slug}` : null;
  const trackedUrl = publicPath ? `${window.location.origin}${publicPath}` : null;
  const scheduled = scheduleMode !== "off" || Boolean(link.scheduled_at || link.scheduled_end_at || link.schedule_weekdays?.length);
  const scheduleStatus = linkScheduleStatus(link);
  const publiclyVisible = isLinkPubliclyVisible(link);
  const destination = getLinkDestination(finalizeAnyLinkUrl(url, { useWhatsappMessage, whatsappMessage }));
  const isMapsLink = isGoogleMapsUrl(link.url) || isGoogleMapsUrl(url);
  const showWhatsappMessage = !isPhoneUrl(link.url) && !isPhoneUrl(url) && (isWhatsAppUrl(url) || isWhatsAppUrl(link.url));
  const showPhone = isPhoneUrl(link.url) || isPhoneUrl(url) || (/^\+?\d[\d\s-]{6,}$/.test(url.trim()) && !url.includes("."));

  const draftFinalUrl = url.trim()
    ? finalizeAnyLinkUrl(url.trim(), { useWhatsappMessage, whatsappMessage })
    : "";
  const isDirty = title.trim() !== link.title.trim() || draftFinalUrl !== link.url;

  function togglePanel(id: PanelId) {
    setPanel((p) => (p === id ? null : id));
  }

  async function saveFields(patch: Partial<Link>, message = "Saved") {
    setSaving(true);
    try {
      const { data } = await api.put<Link>(`/links/${link.id}`, patch);
      onUpdate(link.id, data);
      toast.success(message);
    } catch (err) {
      toast.error((err as { response?: { data?: { error?: string } } }).response?.data?.error ?? "Save failed");
    } finally {
      setSaving(false);
    }
  }

  function saveTitleUrl() {
    if (!title.trim() || !url.trim()) return;
    const finalUrl = finalizeAnyLinkUrl(url.trim(), { useWhatsappMessage, whatsappMessage });
    try {
      new URL(finalUrl);
    } catch {
      return toast.error("Invalid URL");
    }
    const nextSlug = slug.trim() ? slugifyLinkTitle(slug) : slugifyLinkTitle(title);
    saveFields({ title: title.trim(), url: finalUrl, slug: nextSlug }, "Link saved");
    setEditing(false);
  }

  async function copyText(text: string) {
    await navigator.clipboard.writeText(text);
  }

  async function shareNative() {
    if (!trackedUrl) return;
    if (navigator.share) {
      try {
        await navigator.share({ title: link.title, url: trackedUrl });
        return;
      } catch {
        /* fall through */
      }
    }
    await copyText(trackedUrl);
  }

  function setFeatured(next: boolean) {
    onUpdate(link.id, { featured: next });
    saveFields({ featured: next }, next ? "Link featured" : "Featured removed");
  }

  function toggleWeekday(day: number) {
    setWeeklyDays((prev) => (prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort((a, b) => a - b)));
  }

  function saveSchedule() {
    if (scheduleMode === "weekly") {
      if (weeklyDays.length === 0) return toast.error("Pick at least one day");
      if (!dailyStart) return toast.error("Set a start time");
      const patch = {
        schedule_weekdays: weeklyDays,
        schedule_daily_start: fromTimeInputValue(dailyStart),
        schedule_daily_end: dailyEnd ? fromTimeInputValue(dailyEnd) : null,
        scheduled_at: null,
        scheduled_end_at: null,
        active: true,
      };
      onUpdate(link.id, { ...patch, active: true });
      saveFields(patch, "Repeat schedule saved");
      return;
    }
    if (scheduleMode === "once") {
      const patch = {
        scheduled_at: fromDatetimeLocalValue(scheduledAt),
        scheduled_end_at: fromDatetimeLocalValue(scheduledEndAt),
        schedule_weekdays: null,
        schedule_daily_start: null,
        schedule_daily_end: null,
        active: true,
      };
      onUpdate(link.id, { ...patch, active: true });
      saveFields(patch, "Schedule saved");
      return;
    }
    const patch = {
      scheduled_at: null,
      scheduled_end_at: null,
      schedule_weekdays: null,
      schedule_daily_start: null,
      schedule_daily_end: null,
    };
    saveFields(patch, "Schedule cleared");
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "overflow-hidden rounded-2xl border bg-card transition-[box-shadow,border-color]",
        link.active ? "border-border" : "border-dashed opacity-75",
        editing && "border-brand ring-2 ring-brand/25",
        isDirty && !editing && "border-brand/60 ring-1 ring-brand/15",
        panel === "layout" && "ring-2 ring-brand/30",
        isDragging && "shadow-lg",
      )}
    >
      {/* Header */}
      <div className="flex items-start gap-2 p-4 pb-3">
        <button
          {...attributes}
          {...listeners}
          className="mt-1 cursor-grab touch-none rounded p-1 text-muted-foreground hover:bg-muted"
          aria-label="Drag to reorder"
        >
          <GripVertical className="h-5 w-5" />
        </button>
        <div ref={editAreaRef} className="min-w-0 flex-1 space-y-2">
          <div className="flex items-start gap-2">
            <div
              className={cn(
                "min-w-0 flex-1 space-y-2 rounded-xl border px-2 py-1.5 transition-colors",
                editing || isDirty ? "border-brand bg-brand/5 ring-1 ring-brand/20" : "border-transparent",
              )}
            >
              <div className="flex items-center gap-1.5">
                <Input
                  ref={titleInputRef}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  onFocus={handleEditFocus}
                  onBlur={handleEditBlur}
                  placeholder="Link title"
                  className="h-9 border-0 bg-transparent px-0 font-semibold shadow-none focus-visible:ring-0"
                />
                <button
                  type="button"
                  onClick={focusTitle}
                  className="shrink-0 rounded p-0.5 text-muted-foreground transition hover:text-foreground"
                  aria-label="Edit title"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden />
                </button>
              </div>
              <div className="flex items-center gap-1.5">
                {showPhone ? (
                  <>
                    <span className="shrink-0 text-sm text-muted-foreground">tel:+</span>
                    <Input
                      ref={urlInputRef}
                      value={url.replace(/^\+/, "")}
                      onChange={(e) => setUrl(`+${e.target.value.replace(/^\+/, "")}`)}
                      onFocus={handleEditFocus}
                      onBlur={handleEditBlur}
                      placeholder="919876543210"
                      className="h-8 border-0 bg-transparent px-0 text-sm text-muted-foreground shadow-none focus-visible:ring-0"
                    />
                  </>
                ) : (
                  <Input
                    ref={urlInputRef}
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    onFocus={handleEditFocus}
                    onBlur={handleEditBlur}
                    placeholder="https://..."
                    className="h-8 border-0 bg-transparent px-0 text-sm text-muted-foreground shadow-none focus-visible:ring-0"
                  />
                )}
              </div>
              {isDirty && (
                <div className="flex justify-end gap-2 border-t border-brand/20 pt-2">
                  <Button type="button" variant="ghost" size="sm" onClick={cancelEdits} disabled={saving}>
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    className="bg-brand text-brand-foreground hover:bg-brand/90"
                    onClick={saveTitleUrl}
                    disabled={saving}
                  >
                    {saving ? "Saving…" : "Save"}
                  </Button>
                </div>
              )}
            </div>
            <div className="flex shrink-0 flex-col items-end gap-2 pt-0.5">
              {!publiclyVisible && (
                <span className="shrink-0 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-medium text-amber-700 dark:text-amber-400">
                  {!link.active ? "Toggle off" : scheduleStatus === "scheduled" ? "Scheduled" : scheduleStatus === "ended" ? "Ended" : scheduleStatus === "outside_hours" ? "Off hours" : "Hidden"}
                </span>
              )}
              {publiclyVisible && scheduled && (
                <span className="shrink-0 rounded-full bg-brand/15 px-2 py-0.5 text-[10px] font-medium text-brand">Live</span>
              )}
              <div className="flex items-center gap-1">
                <LinkCardToolIcon
                  active={panel === "share"}
                  onClick={() => togglePanel("share")}
                  title="Share link"
                  className="shrink-0"
                >
                  <Share2 className="h-4 w-4" />
                </LinkCardToolIcon>
                <Switch
                  checked={link.active}
                  onCheckedChange={(v) => {
                    onUpdate(link.id, { active: v });
                    saveFields({ active: v }, v ? "Link is live" : "Link hidden");
                  }}
                  aria-label="Show on profile"
                />
              </div>
            </div>
          </div>
          {destination && (
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              {destination.platformId && <SocialIcon platform={destination.platformId} className="h-3.5 w-3.5" />}
              <span>Opens on {destination.label}</span>
            </div>
          )}
          {showWhatsappMessage && (
            <WhatsAppMessageFields
              enabled={useWhatsappMessage}
              onEnabledChange={setUseWhatsappMessage}
              message={whatsappMessage}
              onMessageChange={setWhatsappMessage}
            />
          )}
        </div>
      </div>

      {/* Icon toolbar */}
      <div className="flex items-center gap-0.5 border-t px-3 py-2">
        <LinkCardToolIcon active={panel === "layout"} onClick={() => togglePanel("layout")} title="Layout">
          <LayoutGrid className="h-4 w-4" />
        </LinkCardToolIcon>
        <LinkCardToolIcon active={panel === "thumbnail"} onClick={() => togglePanel("thumbnail")} title="Thumbnail">
          <ImageIcon className="h-4 w-4" />
        </LinkCardToolIcon>
        {isMapsLink && (
          <LinkCardToolIcon active={panel === "maps"} onClick={() => togglePanel("maps")} title="Map display">
            <MapPin className="h-4 w-4" />
          </LinkCardToolIcon>
        )}
        <LinkCardToolIcon active={panel === "schedule" || scheduled} onClick={() => togglePanel("schedule")} title="Schedule">
          <Calendar className="h-4 w-4" />
        </LinkCardToolIcon>
        <LinkCardToolIcon active={panel === "insights"} onClick={() => togglePanel("insights")} title="Insights">
          <BarChart3 className="h-4 w-4" />
        </LinkCardToolIcon>
        <span className="px-1.5 text-xs text-muted-foreground">{link.click_count} clicks</span>
        <div className="flex-1" />
        <LinkCardToolIcon
          active={panel === "delete"}
          onClick={() => togglePanel("delete")}
          title="Delete"
          className={cn(panel === "delete" && "bg-destructive text-destructive-foreground")}
        >
          <Trash2 className="h-4 w-4" />
        </LinkCardToolIcon>
      </div>

      {/* Panels — one at a time */}
      {panel === "layout" && (
        <LinkCardPanel title="Layout" onClose={() => setPanel(null)}>
          <p className="mb-4 text-sm text-muted-foreground">Choose a layout for your link.</p>
          <div className="space-y-3">
            <label className="flex cursor-pointer gap-3 rounded-xl border p-3 transition has-[:checked]:border-brand has-[:checked]:bg-brand/5">
              <input
                type="radio"
                name={`layout-${link.id}`}
                checked={!link.featured}
                onChange={() => setFeatured(false)}
                className="mt-1"
              />
              <div className="flex-1">
                <p className="font-medium">Classic</p>
                <p className="text-xs text-muted-foreground">Efficient, direct and compact.</p>
                <div className="mt-2 rounded-lg border bg-muted/50 px-3 py-2 text-center text-xs font-medium">Link title</div>
              </div>
            </label>
            <label className="flex cursor-pointer gap-3 rounded-xl border p-3 transition has-[:checked]:border-brand has-[:checked]:bg-brand/5">
              <input
                type="radio"
                name={`layout-${link.id}`}
                checked={link.featured}
                onChange={() => setFeatured(true)}
                className="mt-1"
              />
              <div className="flex-1">
                <p className="font-medium">Featured</p>
                <p className="text-xs text-muted-foreground">Stand out with a highlighted button at the top.</p>
                <div className="mt-2 rounded-lg border-2 border-brand/40 bg-muted/50 px-3 py-2 text-center text-xs font-medium">Featured link</div>
              </div>
            </label>
          </div>
        </LinkCardPanel>
      )}

      {panel === "thumbnail" && (
        <LinkCardPanel title="Add Thumbnail" onClose={() => setPanel(null)}>
          <p className="mb-4 text-sm text-muted-foreground">Add a thumbnail or icon to this link.</p>
          {resolveMediaUrl(thumbnail) && (
            <div className="mb-4 flex items-center gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-muted/40">
                <img
                  src={resolveMediaUrl(thumbnail)}
                  alt=""
                  className={cn(
                    "h-full w-full",
                    thumbnailFit === "cover" ? "object-cover" : "object-contain",
                  )}
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="mb-2 text-xs font-medium text-foreground">Image fit</p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={async () => {
                      setThumbnailFit("contain");
                      await saveFields({ thumbnail_fit: "contain" }, "Shows full image");
                    }}
                    className={cn(
                      "rounded-lg px-3 py-2 text-left text-xs font-medium ring-1 transition",
                      thumbnailFit === "contain"
                        ? "bg-brand text-brand-foreground ring-brand"
                        : "bg-background text-muted-foreground ring-border hover:ring-foreground/30",
                    )}
                  >
                    Fit
                    <span className="mt-0.5 block text-[10px] font-normal opacity-80">No crop</span>
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={async () => {
                      setThumbnailFit("cover");
                      await saveFields({ thumbnail_fit: "cover" }, "Fills the square");
                    }}
                    className={cn(
                      "rounded-lg px-3 py-2 text-left text-xs font-medium ring-1 transition",
                      thumbnailFit === "cover"
                        ? "bg-brand text-brand-foreground ring-brand"
                        : "bg-background text-muted-foreground ring-border hover:ring-foreground/30",
                    )}
                  >
                    Fill
                    <span className="mt-0.5 block text-[10px] font-normal opacity-80">May crop</span>
                  </button>
                </div>
              </div>
            </div>
          )}
          <input
            id={`thumb-${link.id}`}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              setUploadingThumb(true);
              try {
                const uploaded = await uploadFile(f);
                setThumbnail(uploaded);
                await saveFields(
                  { thumbnail: uploaded, thumbnail_fit: thumbnailFit },
                  "Thumbnail saved",
                );
              } catch {
                toast.error("Upload failed");
              } finally {
                setUploadingThumb(false);
              }
            }}
          />
          <div className="flex flex-col gap-2">
            <Button type="button" disabled={uploadingThumb || saving} className="w-full bg-brand text-brand-foreground hover:bg-brand/90" asChild>
              <label htmlFor={`thumb-${link.id}`} className="cursor-pointer">
                {uploadingThumb ? "Uploading…" : resolveMediaUrl(thumbnail) ? "Change thumbnail" : "Set thumbnail"}
              </label>
            </Button>
            {resolveMediaUrl(thumbnail) && (
              <Button
                type="button"
                variant="outline"
                disabled={uploadingThumb || saving}
                className="w-full text-destructive hover:bg-destructive/10 hover:text-destructive"
                onClick={async () => {
                  setThumbnail("");
                  const input = document.getElementById(`thumb-${link.id}`) as HTMLInputElement | null;
                  if (input) input.value = "";
                  await saveFields({ thumbnail: null }, "Thumbnail removed");
                }}
              >
                Remove thumbnail
              </Button>
            )}
          </div>
        </LinkCardPanel>
      )}

      {panel === "maps" && isMapsLink && (
        <LinkCardPanel title="Map display" onClose={() => setPanel(null)}>
          <p className="mb-4 text-sm text-muted-foreground">Choose how this Google Maps link appears on your page.</p>
          <div className="space-y-3">
            <label className="flex cursor-pointer gap-3 rounded-xl border p-3 transition has-[:checked]:border-brand has-[:checked]:bg-brand/5">
              <input
                type="radio"
                name={`maps-display-${link.id}`}
                checked={mapsDisplay === "embed"}
                onChange={() => {
                  setMapsDisplay("embed");
                  void saveFields({ maps_display: "embed" }, "Map view enabled");
                }}
                className="mt-1"
              />
              <div className="flex-1">
                <p className="font-medium">Map view</p>
                <p className="text-xs text-muted-foreground">Embedded map preview with a Get directions button.</p>
                <div className="mt-2 overflow-hidden rounded-lg border bg-muted/40">
                  <div className="h-12 bg-gradient-to-b from-emerald-100 to-sky-100" />
                  <div className="px-3 py-2 text-center text-xs font-medium">Get directions</div>
                </div>
              </div>
            </label>
            <label className="flex cursor-pointer gap-3 rounded-xl border p-3 transition has-[:checked]:border-brand has-[:checked]:bg-brand/5">
              <input
                type="radio"
                name={`maps-display-${link.id}`}
                checked={mapsDisplay === "button"}
                onChange={() => {
                  setMapsDisplay("button");
                  void saveFields({ maps_display: "button" }, "Button view enabled");
                }}
                className="mt-1"
              />
              <div className="flex-1">
                <p className="font-medium">Button view</p>
                <p className="text-xs text-muted-foreground">Standard link button — matches your other links.</p>
                <div className="mt-2 rounded-lg border bg-muted/50 px-3 py-2 text-center text-xs font-medium">{title || "Google Maps"}</div>
              </div>
            </label>
          </div>
        </LinkCardPanel>
      )}

      {panel === "schedule" && (
        <LinkCardPanel title="Schedule" onClose={() => setPanel(null)}>
          <p className="mb-3 text-sm text-muted-foreground">Control when this link shows on your public page.</p>
          {!link.active && (
            <p className="mb-4 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-300">
              Turn the toggle <strong>on</strong> (top right) for scheduled links to appear.
            </p>
          )}

          <div className="mb-4 flex rounded-lg border p-1">
            {(["off", "once", "weekly"] as ScheduleMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setScheduleMode(mode)}
                className={cn(
                  "flex-1 rounded-md py-2 text-xs font-medium transition",
                  scheduleMode === mode ? "bg-brand text-brand-foreground" : "text-muted-foreground hover:bg-muted",
                )}
              >
                {mode === "off" ? "Always on" : mode === "once" ? "One-time" : "Repeat weekly"}
              </button>
            ))}
          </div>

          {scheduleMode === "once" && (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label className="text-xs">Go live on</Label>
                <Input type="datetime-local" value={scheduledAt} onChange={(e) => setScheduledAt(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Hide after</Label>
                <Input type="datetime-local" value={scheduledEndAt} onChange={(e) => setScheduledEndAt(e.target.value)} />
              </div>
            </div>
          )}

          {scheduleMode === "weekly" && (
            <div className="space-y-4">
              <div>
                <Label className="text-xs">Quick picks</Label>
                <div className="mt-2 flex flex-wrap gap-2">
                  {Object.entries(SCHEDULE_PRESETS).map(([key, preset]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setWeeklyDays([...preset.days])}
                      className="rounded-full border px-3 py-1 text-xs font-medium transition hover:border-brand hover:bg-brand/5"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <Label className="text-xs">Days</Label>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {WEEKDAY_LABELS.map((label, day) => (
                    <button
                      key={label}
                      type="button"
                      onClick={() => toggleWeekday(day)}
                      className={cn(
                        "h-9 w-10 rounded-lg border text-xs font-medium transition",
                        weeklyDays.includes(day)
                          ? "border-brand bg-brand text-brand-foreground"
                          : "text-muted-foreground hover:bg-muted",
                      )}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs">Show from</Label>
                  <Input type="time" value={dailyStart} onChange={(e) => setDailyStart(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Hide after (optional)</Label>
                  <Input type="time" value={dailyEnd} onChange={(e) => setDailyEnd(e.target.value)} />
                </div>
              </div>
              {weeklyDays.length > 0 && dailyStart && (
                <p className="text-xs text-muted-foreground">
                  Shows on {formatWeeklySummary({ schedule_weekdays: weeklyDays, schedule_daily_start: dailyStart, schedule_daily_end: dailyEnd || null })}
                </p>
              )}
            </div>
          )}

          {scheduleMode === "off" && (
            <p className="text-sm text-muted-foreground">Link follows the toggle only — no time restrictions.</p>
          )}

          <Button
            className="mt-4 w-full bg-brand text-brand-foreground hover:bg-brand/90"
            disabled={saving}
            onClick={saveSchedule}
          >
            {saving ? "Saving…" : "Save schedule"}
          </Button>
        </LinkCardPanel>
      )}

      {panel === "insights" && (
        <LinkCardPanel title="Insights" onClose={() => setPanel(null)}>
          <div className="rounded-xl border">
            <div className="grid grid-cols-2 gap-px bg-border text-center text-sm">
              <div className="bg-card p-3">
                <p className="text-xs text-muted-foreground">Lifetime clicks</p>
                <p className="mt-1 text-2xl font-bold">{link.click_count}</p>
              </div>
              <div className="bg-card p-3">
                <p className="text-xs text-muted-foreground">Status</p>
                <p className="mt-1 font-medium">{link.active ? "Live" : "Hidden"}</p>
              </div>
            </div>
          </div>
          <Button variant="outline" className="mt-4 w-full" asChild>
            <RouterLink to="/admin/analytics">View full analytics</RouterLink>
          </Button>
        </LinkCardPanel>
      )}

      {panel === "share" && (
        <LinkCardPanel title="Share link" onClose={() => setPanel(null)}>
          {trackedUrl ? (
            <div className="space-y-3">
              <div>
                <Label className="text-xs text-muted-foreground">Tracked link</Label>
                <div className="mt-1 flex gap-2">
                  <Input readOnly value={trackedUrl.replace(/^https?:\/\//, "")} className="font-mono text-xs" />
                  <Button variant="outline" size="icon" onClick={() => copyText(trackedUrl)}>
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Page slug</Label>
                <div className="flex items-center rounded-md border border-input bg-card px-3">
                  <span className="text-xs text-muted-foreground">/{username}/</span>
                  <Input
                    className="border-0 px-1 shadow-none focus-visible:ring-0"
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    onBlur={() => saveFields({ slug: slugifyLinkTitle(slug || title) }, "Link saved")}
                    placeholder="my-link"
                  />
                </div>
              </div>
              <Button className="w-full bg-brand text-brand-foreground hover:bg-brand/90" onClick={shareNative}>
                Share link
              </Button>
              <Button variant="ghost" className="w-full text-muted-foreground" onClick={onDuplicate}>
                Duplicate link
              </Button>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Save a title and URL to generate a tracked link.</p>
          )}
        </LinkCardPanel>
      )}

      {panel === "delete" && (
        <LinkCardPanel title="Delete" onClose={() => setPanel(null)}>
          <p className="mb-4 text-sm text-muted-foreground">
            Delete this link permanently. This cannot be undone.
          </p>
          <Button variant="outline" className="w-full gap-2 border-destructive text-destructive hover:bg-destructive/10" onClick={onDelete}>
            <Trash2 className="h-4 w-4" />
            Delete forever
          </Button>
        </LinkCardPanel>
      )}
    </div>
  );
}
