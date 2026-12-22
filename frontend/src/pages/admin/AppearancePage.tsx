import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, uploadFile, resolveMediaUrl, type Theme, type Link, type User, type SocialLink, type SavedTheme, type ProfileSection } from "@/lib/api";
import { DesignPreviewPanel } from "@/components/admin/DesignPreviewPanel";
import { ResizablePreviewAside } from "@/components/admin/ResizablePreviewAside";
import { IdentityTemplatePicker } from "@/components/admin/IdentityTemplatePicker";
import { filterProfileSections } from "@/lib/section-types";
import { useAdminQueryScope } from "@/hooks/useAdminQueryScope";
import { GradientMaker } from "@/components/admin/GradientMaker";
import { WallpaperPositionPad } from "@/components/admin/WallpaperPositionPad";
import { buildLinearGradient, parseLinearGradient } from "@/lib/gradient-css";
import { isThemeBackgroundDark, themeBackgroundStyle } from "@/lib/theme-background";
import { FontPicker } from "@/components/FontPicker";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import {
  BookmarkPlus,
  Circle,
  Fingerprint,
  Image as ImageIcon,
  ImagePlus,
  LayoutGrid,
  Paintbrush,
  Square,
  Trash2,
  Type,
  Undo2,
  Upload,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { isLinkPubliclyVisible } from "@/lib/link-visibility";
import { usePlatformFeatures } from "@/contexts/PlatformFeaturesContext";
import { compressImageFile } from "@/lib/compress-image";
import { BRAND_LOGO_OPTIONS, isBrandLogoId, type BrandLogoId } from "@/lib/branding";

type DesignTab = "identity" | "theme" | "header" | "wallpaper" | "text" | "buttons";
type ThemeView = "customizable" | "curated";
type WallpaperMode = "fill" | "gradient" | "image";

const DESIGN_TABS: { id: DesignTab; label: string; icon: typeof LayoutGrid }[] = [
  { id: "identity", label: "Identity", icon: Fingerprint },
  { id: "theme", label: "Theme", icon: LayoutGrid },
  { id: "header", label: "Header", icon: Circle },
  { id: "wallpaper", label: "Wallpaper", icon: ImageIcon },
  { id: "text", label: "Text", icon: Type },
  { id: "buttons", label: "Buttons", icon: Square },
];

type PresetDef = Partial<Theme> & { label: string; description?: string };

/** Blank-slate starters for the build-your-own flow */
const STARTER_PRESETS: Record<string, PresetDef> = {
  light: { label: "Light", preset: "light", background_color: "#ffffff", background_gradient: null, background_image: null, button_color: "#000000", button_text_color: "#ffffff", text_color: "#0a0a0a" },
  dark: { label: "Dark", preset: "dark", background_color: "#0a0a0a", background_gradient: null, background_image: null, button_color: "#ffffff", button_text_color: "#0a0a0a", text_color: "#ffffff" },
  minimal: { label: "Minimal", preset: "minimal", background_color: "#f5f5f4", background_gradient: null, background_image: null, button_color: "#262626", button_text_color: "#ffffff", text_color: "#0a0a0a" },
};

/** Designer-ready themes with gradients and distinct palettes */
const CURATED_PRESETS: Record<string, PresetDef> = {
  sunset: {
    label: "Sunset",
    description: "Warm peach & rose gradient",
    preset: "curated-sunset",
    background_color: "#ff6b88",
    background_gradient: "linear-gradient(165deg, #ff9a56 0%, #ff6b88 45%, #c44569 100%)",
    background_image: null,
    button_color: "#ffffff",
    button_text_color: "#b8325a",
    text_color: "#ffffff",
    button_style: "soft",
    button_radius: 20,
  },
  ocean: {
    label: "Ocean",
    description: "Deep blue coastal tones",
    preset: "curated-ocean",
    background_color: "#0c4a6e",
    background_gradient: "linear-gradient(165deg, #0ea5e9 0%, #0369a1 50%, #0c4a6e 100%)",
    background_image: null,
    button_color: "#ffffff",
    button_text_color: "#0369a1",
    text_color: "#f0f9ff",
    button_style: "soft",
    button_radius: 16,
  },
  midnight: {
    label: "Midnight",
    description: "Purple night sky fade",
    preset: "curated-midnight",
    background_color: "#1e1b4b",
    background_gradient: "linear-gradient(165deg, #312e81 0%, #1e1b4b 55%, #0f0a1e 100%)",
    background_image: null,
    button_color: "#a78bfa",
    button_text_color: "#1e1b4b",
    text_color: "#ede9fe",
    button_radius: 20,
  },
  forest: {
    label: "Forest",
    description: "Rich evergreen gradient",
    preset: "curated-forest",
    background_color: "#064e3b",
    background_gradient: "linear-gradient(165deg, #34d399 0%, #059669 45%, #064e3b 100%)",
    background_image: null,
    button_color: "#ffffff",
    button_text_color: "#065f46",
    text_color: "#ecfdf5",
    button_style: "soft",
    button_radius: 16,
  },
  creator: {
    label: "Creator",
    description: "Bold pink for influencers",
    preset: "creator",
    background_color: "#fce7f3",
    background_gradient: null,
    background_image: null,
    button_color: "#db2777",
    button_text_color: "#ffffff",
    text_color: "#831843",
  },
  business: {
    label: "Business",
    description: "Professional navy & cyan",
    preset: "business",
    background_color: "#0f172a",
    background_gradient: null,
    background_image: null,
    button_color: "#22d3ee",
    button_text_color: "#0f172a",
    text_color: "#f8fafc",
  },
  agate: {
    label: "Agate",
    description: "Muted stone & charcoal",
    preset: "agate",
    background_color: "#1c1917",
    background_gradient: null,
    background_image: null,
    button_color: "#a8a29e",
    button_text_color: "#1c1917",
    text_color: "#fafaf9",
  },
  bloom: {
    label: "Bloom",
    description: "Soft lilac & magenta",
    preset: "bloom",
    background_color: "#fdf4ff",
    background_gradient: "linear-gradient(180deg, #fdf4ff 0%, #fae8ff 50%, #f5d0fe 100%)",
    background_image: null,
    button_color: "#c026d3",
    button_text_color: "#ffffff",
    text_color: "#701a75",
    button_radius: 20,
  },
  breeze: {
    label: "Breeze",
    description: "Fresh mint & seafoam",
    preset: "breeze",
    background_color: "#ecfdf5",
    background_gradient: "linear-gradient(180deg, #ecfdf5 0%, #d1fae5 50%, #a7f3d0 100%)",
    background_image: null,
    button_color: "#10b981",
    button_text_color: "#ffffff",
    text_color: "#064e3b",
    button_radius: 20,
  },
  ember: {
    label: "Ember",
    description: "Dark ember with orange glow",
    preset: "curated-ember",
    background_color: "#1c0a00",
    background_gradient: "linear-gradient(165deg, #431407 0%, #1c0a00 60%, #0a0300 100%)",
    background_image: null,
    button_color: "#fb923c",
    button_text_color: "#1c0a00",
    text_color: "#ffedd5",
    button_radius: 16,
  },
  noir: {
    label: "Noir",
    description: "High-contrast black & white",
    preset: "curated-noir",
    background_color: "#000000",
    background_gradient: null,
    background_image: null,
    button_color: "#ffffff",
    button_text_color: "#000000",
    text_color: "#ffffff",
    button_style: "outline",
    button_radius: 0,
    button_shadow: "none",
  },
};

const BUTTON_STYLES = [
  { id: "fill", label: "Solid" },
  { id: "soft", label: "Glass" },
  { id: "outline", label: "Outline" },
] as const;

const CORNER_OPTIONS = [
  { id: 0, label: "Square" },
  { id: 12, label: "Round" },
  { id: 20, label: "Rounder" },
  { id: 32, label: "Full" },
] as const;

const SHADOW_OPTIONS = [
  { id: "none", label: "None" },
  { id: "soft", label: "Soft" },
  { id: "hard", label: "Hard" },
] as const;

function themePayload(t: Theme) {
  return {
    preset: t.preset,
    background_color: t.background_color,
    background_gradient: t.background_gradient,
    background_image: t.background_image,
    background_position: t.background_position ?? "50% 50%",
    button_style: t.button_style,
    button_radius: t.button_radius,
    button_shadow: t.button_shadow,
    button_color: t.button_color,
    button_text_color: t.button_text_color,
    font_family: t.font_family,
    text_color: t.text_color,
    avatar_shape: t.avatar_shape,
    brand_logo: t.brand_logo ?? null,
    show_footer: t.show_footer,
    show_forms: t.show_forms,
    show_contact_card: t.show_contact_card,
  };
}

function themesEqual(a: Theme, b: Theme) {
  return JSON.stringify(themePayload(a)) === JSON.stringify(themePayload(b));
}

function savedThemeToDraft(saved: SavedTheme): Partial<Theme> {
  return {
    preset: `custom-${saved.id}`,
    background_color: saved.background_color,
    background_gradient: saved.background_gradient,
    background_image: saved.background_image,
    background_position: saved.background_position ?? "50% 50%",
    button_style: saved.button_style,
    button_radius: saved.button_radius,
    button_shadow: saved.button_shadow,
    button_color: saved.button_color,
    button_text_color: saved.button_text_color,
    font_family: saved.font_family,
    text_color: saved.text_color,
    avatar_shape: saved.avatar_shape,
    brand_logo: saved.brand_logo ?? null,
  };
}

function selectedBrandLogoId(t: Theme): BrandLogoId {
  if (isBrandLogoId(t.brand_logo)) return t.brand_logo;
  return isThemeBackgroundDark(t) ? "full_white" : "full_color";
}

function wallpaperMode(t: Theme): WallpaperMode {
  if (t.background_image) return "image";
  if (t.background_gradient) return "gradient";
  return "fill";
}

function applyPreset(patch: (next: Partial<Theme>) => void, preset: PresetDef) {
  patch({
    ...preset,
    background_image: preset.background_image ?? null,
    background_gradient: preset.background_gradient ?? null,
  });
}

function PresetCard({
  preset,
  selected,
  onSelect,
  curated = false,
}: {
  preset: PresetDef;
  selected: boolean;
  onSelect: () => void;
  curated?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        "overflow-hidden rounded-xl border-2 p-3 text-left transition",
        curated ? "aspect-[4/5]" : "aspect-[3/4]",
        selected ? "border-foreground ring-2 ring-foreground/20" : "border-transparent hover:border-muted-foreground/30",
      )}
      style={themeBackgroundStyle(preset)}
    >
      <div className="mb-3 text-lg font-serif" style={{ color: preset.text_color }}>Aa</div>
      <div
        className="mb-3 h-8 rounded-md"
        style={{
          background: preset.button_style === "outline" ? "transparent" : preset.button_color,
          border: preset.button_style === "outline" ? `2px solid ${preset.button_color}` : undefined,
        }}
      />
      <div className="text-xs font-semibold" style={{ color: preset.text_color }}>{preset.label}</div>
      {curated && preset.description && (
        <div className="mt-1 text-[10px] leading-snug opacity-80" style={{ color: preset.text_color }}>
          {preset.description}
        </div>
      )}
    </button>
  );
}

export default function AppearancePage() {
  const qc = useQueryClient();
  const scope = useAdminQueryScope();
  const { isEnabled } = usePlatformFeatures();
  const [searchParams] = useSearchParams();
  const [tab, setTab] = useState<DesignTab>("identity");
  const [themeView, setThemeView] = useState<ThemeView>("customizable");
  const [saveOpen, setSaveOpen] = useState(false);
  const [themeName, setThemeName] = useState("");
  const [savingCustom, setSavingCustom] = useState(false);
  const [saving, setSaving] = useState(false);
  const [wallpaperUiMode, setWallpaperUiMode] = useState<WallpaperMode>("fill");
  const [uploadingWallpaper, setUploadingWallpaper] = useState(false);
  const [wallpaperPreviewOpen, setWallpaperPreviewOpen] = useState(false);
  const wallpaperFileRef = useRef<HTMLInputElement>(null);

  const { data: profile } = useQuery({
    queryKey: ["my-profile", scope],
    queryFn: async () => {
      const { data } = await api.get<User>("/users/profile");
      return data;
    },
  });
  const { data: links = [] } = useQuery({
    queryKey: ["links", scope],
    queryFn: async () => {
      const { data } = await api.get<Link[]>("/links");
      return data;
    },
  });
  const previewLinks = links.filter((l) => isLinkPubliclyVisible(l));
  const { data: socials } = useQuery({
    queryKey: ["socials-preview", scope],
    queryFn: async () => {
      const { data } = await api.get<SocialLink[]>("/socials");
      return data.filter((s) => s.active);
    },
  });
  const { data: themeData } = useQuery({
    queryKey: ["my-theme", scope],
    queryFn: async () => {
      const { data } = await api.get<Theme>("/themes");
      return data;
    },
  });
  const { data: savedThemes = [] } = useQuery({
    queryKey: ["saved-themes", scope],
    queryFn: async () => {
      const { data } = await api.get<SavedTheme[]>("/themes/saved");
      return data;
    },
  });
  const { data: profileSections = [] } = useQuery({
    queryKey: ["profile-sections", scope],
    queryFn: async () => (await api.get<ProfileSection[]>("/sections")).data,
  });

  const [draft, setDraft] = useState<Theme | null>(null);
  const [saved, setSaved] = useState<Theme | null>(null);
  const undoStack = useRef<Theme[]>([]);
  const [canUndo, setCanUndo] = useState(false);

  useEffect(() => {
    if (themeData) {
      setDraft(themeData);
      setSaved(themeData);
      setWallpaperUiMode(wallpaperMode(themeData));
      undoStack.current = [];
      setCanUndo(false);
    }
  }, [themeData]);

  useEffect(() => {
    if (searchParams.get("tour") !== "1") return;
    const tourTab = searchParams.get("designTab");
    const valid = DESIGN_TABS.some((t) => t.id === tourTab);
    if (valid && tourTab) setTab(tourTab as DesignTab);
  }, [searchParams]);

  const isDirty = useMemo(() => draft && saved && !themesEqual(draft, saved), [draft, saved]);

  if (!draft || !saved || !profile) {
    return <div className="flex h-full items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-2 border-brand border-t-transparent" /></div>;
  }

  function patch(next: Partial<Theme>) {
    setDraft((t) => {
      if (!t) return t;
      undoStack.current = [...undoStack.current.slice(-39), t];
      setCanUndo(true);
      const merged = { ...t, ...next };
      if ("background_image" in next || "background_gradient" in next) {
        setWallpaperUiMode(wallpaperMode(merged));
      }
      return merged;
    });
  }

  function undoDesign() {
    const stack = undoStack.current;
    if (stack.length === 0) return;
    const prev = stack[stack.length - 1]!;
    undoStack.current = stack.slice(0, -1);
    setCanUndo(undoStack.current.length > 0);
    setDraft(prev);
    setWallpaperUiMode(wallpaperMode(prev));
  }

  async function persistAppearance() {
    setSaving(true);
    try {
      const { data } = await api.put<Theme>("/themes", draft);
      setDraft(data);
      setSaved(data);
      undoStack.current = [];
      setCanUndo(false);
      qc.invalidateQueries({ queryKey: ["my-theme"] });
      toast.success("Design saved");
    } catch (err) {
      toast.error((err as { response?: { data?: { error?: string } } }).response?.data?.error ?? "Save failed");
    } finally {
      setSaving(false);
    }
  }

  function discardChanges() {
    if (!saved) return;
    setDraft(saved);
    setWallpaperUiMode(wallpaperMode(saved));
    undoStack.current = [];
    setCanUndo(false);
  }

  async function saveCustomTheme() {
    if (!draft) return;
    const name = themeName.trim();
    if (!name) return toast.error("Enter a theme name");
    setSavingCustom(true);
    try {
      await api.post("/themes/saved", { name, ...themePayload(draft) });
      toast.success("Theme saved to library");
      setThemeName("");
      setSaveOpen(false);
      qc.invalidateQueries({ queryKey: ["saved-themes"] });
    } catch (err) {
      toast.error((err as { response?: { data?: { error?: string } } }).response?.data?.error ?? "Save failed");
    } finally {
      setSavingCustom(false);
    }
  }

  function applySavedTheme(savedTheme: SavedTheme) {
    patch(savedThemeToDraft(savedTheme));
  }

  async function deleteSaved(id: string) {
    await api.delete(`/themes/saved/${id}`);
    toast.success("Theme deleted");
    qc.invalidateQueries({ queryKey: ["saved-themes"] });
    if (draft?.preset === `custom-${id}`) patch({ preset: "custom" });
  }

  function setWallpaperMode(mode: WallpaperMode) {
    setWallpaperUiMode(mode);
    setDraft((t) => {
      if (!t) return t;
      if (mode === "fill") {
        return { ...t, background_gradient: null, background_image: null };
      }
      if (mode === "gradient") {
        const stop = parseLinearGradient(t.background_gradient, t.background_color);
        return {
          ...t,
          background_image: null,
          background_gradient: t.background_gradient || buildLinearGradient(stop),
        };
      }
      return { ...t, background_gradient: null };
    });
  }

  const previewProfile = {
    username: profile.username,
    display_name: profile.display_name,
    bio: profile.bio,
    avatar_url: profile.avatar_url,
    verified: profile.verified,
  };

  const wpMode = wallpaperUiMode;

  return (
    <div className="flex h-full min-h-0">
      <div className="flex min-w-0 flex-1" data-tour="design-tabs">
        <aside className="hidden w-[52px] shrink-0 flex-col border-r bg-muted/20 py-3 sm:flex">
          {DESIGN_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              title={t.label}
              onClick={() => setTab(t.id)}
              className={cn(
                "relative mx-1.5 flex items-center justify-center rounded-lg p-2.5 transition-colors",
                tab === t.id
                  ? "bg-background text-primary shadow-sm ring-1 ring-border"
                  : "text-muted-foreground hover:bg-background/80 hover:text-foreground",
              )}
            >
              {tab === t.id && (
                <span className="absolute left-0 top-1/2 h-6 w-0.5 -translate-y-1/2 rounded-full bg-primary" />
              )}
              <t.icon className="h-5 w-5" />
            </button>
          ))}
        </aside>

        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <div className="shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-background px-4 py-3 md:px-6">
            <div>
              <h1 className="text-lg font-semibold tracking-tight md:text-xl">
                {tab === "identity" ? "Identity" : "Design"}
              </h1>
              <p className={cn("text-xs md:text-sm", isDirty ? "text-amber-600" : "text-muted-foreground")}>
                {tab === "identity"
                  ? "Pick a template to set your profile layout"
                  : isDirty
                    ? "Unsaved changes"
                    : "All changes saved"}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {canUndo && (
                <Button variant="outline" onClick={undoDesign} disabled={saving}>
                  <Undo2 className="mr-1.5 h-4 w-4" />
                  Undo
                </Button>
              )}
              {isDirty && (
                <Button variant="outline" onClick={discardChanges} disabled={saving}>Discard</Button>
              )}
              <Button onClick={persistAppearance} disabled={!isDirty || saving} className="bg-brand text-brand-foreground hover:bg-brand/90">
                {saving ? "Saving…" : "Save changes"}
              </Button>
            </div>
          </div>

          <div className="flex gap-2 overflow-x-auto border-b px-4 py-2 sm:hidden">
            {DESIGN_TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={cn(
                  "shrink-0 rounded-full px-3 py-1.5 text-xs font-medium",
                  tab === t.id ? "bg-foreground text-background" : "bg-muted text-muted-foreground",
                )}
              >
                {t.label}
              </button>
            ))}
          </div>
          </div>

          <div
            data-tour="design-panel"
            className={cn(
              "flex-1",
              tab === "identity" ? "overflow-y-auto" : "overflow-y-auto px-4 py-6 md:px-8",
            )}
          >
            {tab === "identity" && (
              <IdentityTemplatePicker
                currentTemplateId={draft.template_id}
                onApplied={(theme) => {
                  setDraft(theme);
                  setSaved(theme);
                  setWallpaperUiMode(wallpaperMode(theme));
                }}
              />
            )}

            {tab === "theme" && (
              <section className="max-w-3xl">
                <div className="mb-6 flex gap-6 border-b">
                  {(["customizable", "curated"] as ThemeView[]).map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setThemeView(v)}
                      className={cn(
                        "border-b-2 pb-2 text-sm font-medium capitalize transition",
                        themeView === v ? "border-foreground text-foreground" : "border-transparent text-muted-foreground",
                      )}
                    >
                      {v}
                    </button>
                  ))}
                </div>
                {themeView === "customizable" ? (
                  <>
                    <div className="mb-4 flex items-center justify-between gap-4">
                      <p className="text-sm text-muted-foreground">
                        Start from scratch or a simple base, then customize wallpaper, text, and buttons in the sidebar.
                      </p>
                      <Button variant="outline" size="sm" className="shrink-0" onClick={() => setSaveOpen(true)}>
                        <BookmarkPlus className="mr-1.5 h-4 w-4" /> Save current
                      </Button>
                    </div>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                      <button
                        type="button"
                        onClick={() => patch({ preset: "custom", background_gradient: null, background_image: null })}
                        className={cn(
                          "flex aspect-[3/4] flex-col items-center justify-center rounded-xl border-2 bg-muted/40 transition",
                          draft.preset === "custom" ? "border-foreground" : "border-transparent hover:border-muted-foreground/30",
                        )}
                      >
                        <Paintbrush className="mb-2 h-6 w-6 text-muted-foreground" />
                        <span className="text-sm font-medium">Custom</span>
                        <span className="mt-1 px-2 text-center text-[10px] text-muted-foreground">Full control</span>
                      </button>
                      {Object.entries(STARTER_PRESETS).map(([key, preset]) => (
                        <PresetCard
                          key={key}
                          preset={preset}
                          selected={draft.preset === key}
                          onSelect={() => applyPreset(patch, preset)}
                        />
                      ))}
                    </div>
                    {savedThemes.length > 0 && (
                      <>
                        <h3 className="mb-3 mt-8 text-sm font-semibold">My saved themes</h3>
                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                          {savedThemes.map((st) => (
                            <div key={st.id} className="relative">
                              <button
                                type="button"
                                onClick={() => applySavedTheme(st)}
                                className={cn(
                                  "aspect-[3/4] w-full rounded-xl border-2 p-3 text-left transition",
                                  draft.preset === `custom-${st.id}` ? "border-foreground" : "border-transparent",
                                )}
                                style={{ background: st.background_color }}
                              >
                                <div className="mb-3 h-8 rounded-md" style={{ background: st.button_color }} />
                                <div className="truncate text-xs font-medium" style={{ color: st.text_color }}>{st.name}</div>
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteSaved(st.id)}
                                className="absolute right-2 top-2 rounded-md bg-background/90 p-1 text-destructive shadow-sm"
                                aria-label={`Delete ${st.name}`}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </>
                    )}
                  </>
                ) : (
                  <>
                    <p className="mb-6 text-sm text-muted-foreground">
                      Designer themes with gradients and polished palettes — pick one and publish, or tweak in the sidebar.
                    </p>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                      {Object.entries(CURATED_PRESETS).map(([key, preset]) => (
                        <PresetCard
                          key={key}
                          preset={preset}
                          curated
                          selected={draft.preset === preset.preset}
                          onSelect={() => applyPreset(patch, preset)}
                        />
                      ))}
                    </div>
                  </>
                )}
              </section>
            )}

            {tab === "header" && (
              <section className="max-w-xl space-y-8">
                <div>
                  <h2 className="text-lg font-semibold">Header</h2>
                  <p className="mt-1 text-sm text-muted-foreground">Profile image and title layout on your page</p>
                </div>
                <Field label="Avatar shape">
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { id: "circle", label: "Circle" },
                      { id: "square", label: "Square" },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => patch({ avatar_shape: opt.id })}
                        className={cn(
                          "rounded-xl border-2 px-4 py-6 text-sm font-medium transition",
                          draft.avatar_shape === opt.id ? "border-foreground bg-muted/50" : "border-border hover:border-muted-foreground/40",
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </Field>
                <Field label="LYNQ logo">
                  <div className="grid grid-cols-2 gap-3">
                    {BRAND_LOGO_OPTIONS.map((opt) => {
                      const selected = selectedBrandLogoId(draft) === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => patch({ brand_logo: opt.id })}
                          className={cn(
                            "flex flex-col items-stretch gap-2 rounded-xl border-2 p-3 text-left transition",
                            selected ? "border-foreground bg-muted/50" : "border-border hover:border-muted-foreground/40",
                          )}
                        >
                          <div
                            className={cn(
                              "flex h-14 items-center justify-center rounded-lg px-3",
                              opt.tile === "dark" ? "bg-[#050816]" : "bg-white ring-1 ring-border",
                            )}
                          >
                            <img
                              src={opt.src}
                              alt=""
                              className={opt.full ? "h-7 w-auto max-w-full object-contain" : "h-8 w-8 object-contain"}
                            />
                          </div>
                          <div>
                            <p className="text-sm font-medium">{opt.label}</p>
                            <p className="text-xs text-muted-foreground">{opt.hint}</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </Field>
                <p className="text-xs text-muted-foreground">
                  Edit your profile photo, display name, and bio in{" "}
                  <a href="/admin/profile" className="text-brand underline">Profile</a>.
                </p>
              </section>
            )}

            {tab === "wallpaper" && (
              <section className="max-w-xl space-y-8">
                <div>
                  <h2 className="text-lg font-semibold">Wallpaper</h2>
                  <p className="mt-1 text-sm text-muted-foreground">Background behind your links</p>
                </div>
                <Field label="Wallpaper style">
                  <div className="grid grid-cols-3 gap-3">
                    {([
                      { id: "fill" as const, label: "Fill" },
                      { id: "gradient" as const, label: "Gradient" },
                      { id: "image" as const, label: "Image" },
                    ]).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setWallpaperMode(opt.id)}
                        className={cn(
                          "rounded-xl border-2 px-3 py-4 text-sm font-medium transition",
                          wpMode === opt.id ? "border-foreground" : "border-border hover:border-muted-foreground/40",
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </Field>
                {wpMode === "fill" && (
                  <ColorField label="Background color" value={draft.background_color} onChange={(v) => patch({ background_color: v })} />
                )}
                {wpMode === "gradient" && (
                  <GradientMaker
                    value={draft.background_gradient}
                    fallbackFrom={draft.background_color}
                    onChange={(css) => {
                      const { colors } = parseLinearGradient(css, draft.background_color);
                      patch({ background_gradient: css, background_color: colors[0] });
                    }}
                  />
                )}
                {wpMode === "image" && (
                  <div className="space-y-3">
                    <Label>Wallpaper image</Label>
                    <button
                      type="button"
                      disabled={!draft.background_image}
                      onClick={() => draft.background_image && setWallpaperPreviewOpen(true)}
                      className={cn(
                        "block w-full overflow-hidden rounded-2xl border bg-muted/40 text-left transition",
                        draft.background_image && "cursor-zoom-in hover:border-foreground/40",
                      )}
                    >
                      {draft.background_image ? (
                        <img
                          src={resolveMediaUrl(draft.background_image)}
                          alt="Wallpaper preview"
                          className="mx-auto max-h-72 w-full object-contain"
                        />
                      ) : (
                        <div className="flex h-48 flex-col items-center justify-center gap-2 px-4 text-center">
                          <ImagePlus className="h-8 w-8 text-muted-foreground/50" />
                          <p className="text-sm text-muted-foreground">No image yet</p>
                          <p className="text-xs text-muted-foreground">PNG or JPG · under 5 MB</p>
                        </div>
                      )}
                    </button>
                    {draft.background_image && (
                      <div className="space-y-4">
                        <WallpaperPositionPad
                          imageUrl={draft.background_image}
                          position={draft.background_position}
                          onChange={(background_position) => patch({ background_position })}
                        />
                        <button
                          type="button"
                          className="text-xs font-medium text-brand underline-offset-2 hover:underline"
                          onClick={() => setWallpaperPreviewOpen(true)}
                        >
                          View full image
                        </button>
                      </div>
                    )}
                    <input
                      ref={wallpaperFileRef}
                      type="file"
                      accept="image/png,image/jpeg,.png,.jpg,.jpeg"
                      className="hidden"
                      onChange={async (e) => {
                        const input = e.currentTarget;
                        const f = input.files?.[0];
                        input.value = "";
                        if (!f) return;
                        setUploadingWallpaper(true);
                        try {
                          const compressed = await compressImageFile(f, {
                            maxEdge: 1920,
                            quality: 0.82,
                            filename: "wallpaper",
                          });
                          const url = await uploadFile(compressed);
                          patch({
                            background_image: url,
                            background_gradient: null,
                            background_position: draft.background_position ?? "50% 50%",
                          });
                          toast.success("Wallpaper updated");
                        } catch (err) {
                          toast.error(
                            err instanceof Error ? err.message : "Upload failed",
                          );
                        } finally {
                          setUploadingWallpaper(false);
                        }
                      }}
                    />
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={uploadingWallpaper}
                        onClick={() => wallpaperFileRef.current?.click()}
                      >
                        <Upload className="mr-1.5 h-3.5 w-3.5" />
                        {uploadingWallpaper
                          ? "Uploading…"
                          : draft.background_image
                            ? "Replace image"
                            : "Upload image"}
                      </Button>
                      {draft.background_image && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="text-destructive hover:text-destructive"
                          disabled={uploadingWallpaper}
                          onClick={() => patch({ background_image: null })}
                        >
                          <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                          Remove
                        </Button>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Images are resized and compressed automatically for faster loading.
                    </p>
                    <Dialog open={wallpaperPreviewOpen} onOpenChange={setWallpaperPreviewOpen}>
                      <DialogContent className="max-h-[90vh] max-w-3xl overflow-hidden p-2 sm:p-3">
                        <DialogHeader className="sr-only">
                          <DialogTitle>Wallpaper preview</DialogTitle>
                        </DialogHeader>
                        {draft.background_image && (
                          <img
                            src={resolveMediaUrl(draft.background_image)}
                            alt="Full wallpaper"
                            className="max-h-[80vh] w-full rounded-lg object-contain"
                          />
                        )}
                      </DialogContent>
                    </Dialog>
                  </div>
                )}
              </section>
            )}

            {tab === "text" && (
              <section className="max-w-xl space-y-6">
                <div>
                  <h2 className="text-lg font-semibold">Text</h2>
                  <p className="mt-1 text-sm text-muted-foreground">Font and colors for your page copy</p>
                </div>
                <Field label="Page font">
                  <FontPicker value={draft.font_family} onChange={(font) => patch({ font_family: font })} />
                </Field>
                <ColorField label="Page text color" value={draft.text_color} onChange={(v) => patch({ text_color: v })} />
              </section>
            )}

            {tab === "buttons" && (
              <section className="max-w-xl space-y-8">
                <div>
                  <h2 className="text-lg font-semibold">Buttons</h2>
                  <p className="mt-1 text-sm text-muted-foreground">Style for your link buttons</p>
                </div>
                <Field label="Button style">
                  <div className="grid grid-cols-3 gap-3">
                    {BUTTON_STYLES.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => patch({ button_style: s.id })}
                        className={cn(
                          "rounded-xl border-2 px-3 py-5 text-sm font-medium transition",
                          draft.button_style === s.id ? "border-foreground" : "border-border",
                        )}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </Field>
                <Field label="Corner roundness">
                  <div className="grid grid-cols-4 gap-2">
                    {CORNER_OPTIONS.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => patch({ button_radius: c.id })}
                        className={cn(
                          "rounded-lg border-2 py-3 text-xs font-medium transition",
                          draft.button_radius === c.id ? "border-foreground bg-muted/50" : "border-border",
                        )}
                      >
                        {c.label}
                      </button>
                    ))}
                  </div>
                </Field>
                <Field label="Button shadow">
                  <div className="flex flex-wrap gap-2">
                    {SHADOW_OPTIONS.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => patch({ button_shadow: s.id })}
                        className={cn(
                          "rounded-full border px-4 py-2 text-sm font-medium transition",
                          draft.button_shadow === s.id ? "border-foreground bg-foreground text-background" : "border-border",
                        )}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </Field>
                <ColorField label="Button color" value={draft.button_color} onChange={(v) => patch({ button_color: v })} />
                <ColorField label="Button text color" value={draft.button_text_color} onChange={(v) => patch({ button_text_color: v })} />
              </section>
            )}

          </div>
        </div>
      </div>

      {tab !== "identity" && (
      <ResizablePreviewAside defaultWidth={400} visibleFrom="lg" innerClassName="p-6">
        <DesignPreviewPanel
          username={profile.username}
          profile={previewProfile}
          links={previewLinks}
          socials={socials ?? []}
          theme={draft}
          showFooter={draft.show_footer !== false}
          contactCard={draft.show_contact_card !== false ? { enabled: true } : null}
          crm={isEnabled("crm") ? { enabled: true } : null}
          sections={filterProfileSections(profileSections)}
        />
      </ResizablePreviewAside>
      )}

      <Dialog open={saveOpen} onOpenChange={setSaveOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Save to theme library</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">Save your current design as a reusable preset.</p>
          <div className="space-y-1.5">
            <Label htmlFor="theme-name">Theme name</Label>
            <Input
              id="theme-name"
              placeholder="e.g. Summer vibes"
              value={themeName}
              onChange={(e) => setThemeName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && saveCustomTheme()}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSaveOpen(false)}>Cancel</Button>
            <Button onClick={saveCustomTheme} disabled={savingCustom} className="bg-brand text-brand-foreground hover:bg-brand/90">
              {savingCustom ? "Saving…" : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <Label className="text-sm font-medium">{label}</Label>
      {children}
    </div>
  );
}

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="space-y-2">
      <Label className="text-sm font-medium">{label}</Label>
      <div className="flex items-center gap-3">
        <Input value={value} onChange={(e) => onChange(e.target.value)} className="font-mono text-sm" />
        <label className="relative h-10 w-10 shrink-0 cursor-pointer overflow-hidden rounded-full border shadow-sm">
          <input type="color" value={value} onChange={(e) => onChange(e.target.value)} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
          <span className="block h-full w-full" style={{ background: value }} />
        </label>
      </div>
    </div>
  );
}
