import { useMemo, useState, useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Check,
  Loader2,
  Search,
  Sparkles,
  Star,
  TrendingUp,
} from "lucide-react";
import { api, type Theme } from "@/lib/api";
import { useAdminQueryScope } from "@/hooks/useAdminQueryScope";
import { PAGE_TEMPLATES, type PageTemplate } from "@/lib/page-templates";
import type { ProfileSection } from "@/lib/section-types";
import {
  badgeLabel,
  galleryMetaFor,
  premiumStylePreview,
  type IdentityBadge,
} from "@/lib/identity-gallery";
import { previewForTemplateId } from "@/lib/identity-page-data";
import {
  FEATURED_TEMPLATE_IDS,
  IDENTITY_PICKER_CATEGORIES,
  PREMIUM_STYLE_IDS,
  type IdentityPickerCategory,
  type IdentityPickerFilter,
  matchesPickerFilter,
  matchesPickerSearch,
  usageLabel,
} from "@/lib/identity-picker-data";
import { PremiumDeviceMockup } from "@/components/templates/PremiumDeviceMockup";
import { IdentityPhonePreview } from "@/components/templates/IdentityPhonePreview";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

type ApplyResponse = {
  theme: Theme;
  sections: ProfileSection[];
  template_id: string;
};

function BadgePill({ badge }: { badge: IdentityBadge }) {
  const styles: Partial<Record<IdentityBadge, string>> = {
    "most-popular": "bg-primary/10 text-primary",
    trending: "bg-violet-500/10 text-violet-600",
    new: "bg-emerald-500/10 text-emerald-600",
    premium: "bg-amber-500/10 text-amber-700",
    recommended: "bg-sky-500/10 text-sky-700",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
        styles[badge] ?? "bg-muted text-muted-foreground",
      )}
    >
      {badge === "most-popular" && <Star className="h-2.5 w-2.5" />}
      {badge === "trending" && <TrendingUp className="h-2.5 w-2.5" />}
      {badge === "recommended" && <Sparkles className="h-2.5 w-2.5" />}
      {badgeLabel(badge)}
    </span>
  );
}

function BlankProfileLaunchCard({
  template,
  selected,
  active,
  onSelect,
  onUse,
  pending,
}: {
  template: PageTemplate;
  selected: boolean;
  active: boolean;
  onSelect: () => void;
  onUse: () => void;
  pending: boolean;
}) {
  const meta = galleryMetaFor(template);
  const usage = usageLabel(template.id);

  return (
    <article
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(e) => e.key === "Enter" && onSelect()}
      onMouseEnter={onSelect}
      className={cn(
        "group relative flex cursor-pointer gap-4 overflow-hidden rounded-xl border p-4 transition-all duration-200 sm:items-center",
        "bg-gradient-to-r from-[#dbeafe] via-[#eff6ff] to-white",
        selected
          ? "border-primary/40 ring-2 ring-primary/20 shadow-md"
          : "border-primary/15 hover:border-primary/30 hover:shadow-sm",
      )}
    >
      <div className="relative shrink-0">
        <div className="scale-[0.72] origin-left sm:scale-[0.8]">
          <PremiumDeviceMockup
            config={previewForTemplateId(template.id)}
            templateId={template.id}
            size="carousel"
            glow={false}
          />
        </div>
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-white/80 px-2 py-0.5 text-[10px] font-semibold text-sky-700 shadow-sm ring-1 ring-sky-200/80">
            <Sparkles className="h-3 w-3" /> Recommended
          </span>
          {active && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-600">
              <Check className="h-3 w-3" /> Active
            </span>
          )}
        </div>
        <h3 className="mt-2 text-base font-semibold tracking-tight">{template.name}</h3>
        <p className="mt-1 line-clamp-2 text-sm leading-snug text-muted-foreground">{meta.description}</p>
        {usage && <p className="mt-2 text-xs text-muted-foreground/70">{usage}</p>}
      </div>

      <Button
        size="sm"
        variant={active ? "outline" : "brand"}
        className="hidden h-9 shrink-0 rounded-lg px-4 sm:inline-flex"
        disabled={pending || active}
        onClick={(e) => {
          e.stopPropagation();
          onUse();
        }}
      >
        {active ? "Active" : "Use"}
      </Button>
    </article>
  );
}

function FeaturedCard({
  template,
  selected,
  active,
  onSelect,
  onUse,
  pending,
}: {
  template: PageTemplate;
  selected: boolean;
  active: boolean;
  onSelect: () => void;
  onUse: () => void;
  pending: boolean;
}) {
  const meta = galleryMetaFor(template);
  const usage = usageLabel(template.id);

  return (
    <article
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(e) => e.key === "Enter" && onSelect()}
      onMouseEnter={onSelect}
      className={cn(
        "group relative flex cursor-pointer flex-col overflow-hidden rounded-xl border bg-card transition-all duration-200",
        selected
          ? "border-primary/40 ring-2 ring-primary/15 shadow-md"
          : "border-border hover:border-primary/20 hover:shadow-sm",
      )}
    >
      <div className="relative flex items-center justify-center bg-gradient-to-b from-slate-50/90 to-white px-3 py-5">
        <div className="absolute left-3 top-3">
          {active ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-600">
              <Check className="h-3 w-3" /> Active
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary">
              <Star className="h-2.5 w-2.5" /> Popular
            </span>
          )}
        </div>
        <div className="scale-[0.78] transition-transform duration-200 group-hover:scale-[0.82]">
          <PremiumDeviceMockup
            config={previewForTemplateId(template.id)}
            templateId={template.id}
            size="carousel"
            glow={false}
          />
        </div>
      </div>

      <div className="flex flex-1 flex-col p-3.5">
        <h3 className="text-sm font-semibold tracking-tight">{template.name}</h3>
        <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{meta.description}</p>
        {usage && <p className="mt-1.5 text-[10px] text-muted-foreground/70">{usage}</p>}
        <Button
          size="sm"
          variant={active ? "outline" : "brand"}
          className="mt-3 h-8 rounded-lg text-xs"
          disabled={pending || active}
          onClick={(e) => {
            e.stopPropagation();
            onUse();
          }}
        >
          {active ? "Active" : "Use template"}
        </Button>
      </div>
    </article>
  );
}

function CompactTemplateCard({
  template,
  selected,
  active,
  onSelect,
  onUse,
  pending,
}: {
  template: PageTemplate;
  selected: boolean;
  active: boolean;
  onSelect: () => void;
  onUse: () => void;
  pending: boolean;
}) {
  const meta = galleryMetaFor(template);
  const badge = meta.badges?.[0];

  return (
    <article
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(e) => e.key === "Enter" && onSelect()}
      onMouseEnter={onSelect}
      className={cn(
        "group flex cursor-pointer gap-3 rounded-lg border bg-card p-2.5 transition-all duration-200",
        selected
          ? "border-primary/40 ring-1 ring-primary/20"
          : "border-border hover:border-primary/25 hover:shadow-md",
      )}
    >
      <div className="shrink-0 transition-transform duration-200 group-hover:scale-105">
        <IdentityPhonePreview config={galleryMetaFor(template).preview} size="sm" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-2">
          <h4 className="text-sm font-semibold leading-tight">{template.name}</h4>
          {active && <Check className="h-4 w-4 shrink-0 text-emerald-500" />}
        </div>
        <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{template.tagline}</p>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {badge && <BadgePill badge={badge} />}
          {usageLabel(template.id) && (
            <span className="text-[10px] text-muted-foreground">{usageLabel(template.id)}</span>
          )}
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="mt-auto h-7 w-fit px-0 text-xs font-medium text-primary hover:bg-transparent"
          disabled={pending || active}
          onClick={(e) => {
            e.stopPropagation();
            onUse();
          }}
        >
          {active ? "Active" : "Use →"}
        </Button>
      </div>
    </article>
  );
}

function PremiumStyleCard({
  template,
  selected,
  active,
  onSelect,
  onUse,
  pending,
}: {
  template: PageTemplate;
  selected: boolean;
  active: boolean;
  onSelect: () => void;
  onUse: () => void;
  pending: boolean;
}) {
  const preview = premiumStylePreview(template.id);
  if (!preview) return null;
  const { styleNote, ...config } = preview;

  return (
    <article
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(e) => e.key === "Enter" && onSelect()}
      onMouseEnter={onSelect}
      className={cn(
        "group flex cursor-pointer flex-col overflow-hidden rounded-lg border bg-card transition-all duration-200",
        selected
          ? "border-violet-400/40 ring-1 ring-violet-400/20"
          : "border-border hover:border-violet-300/40 hover:shadow-sm",
      )}
    >
      <div className="flex items-center justify-center bg-muted/20 p-4">
        <div className="scale-90 transition-transform duration-200 group-hover:scale-95">
          <IdentityPhonePreview
            config={config}
            size="md"
            glassButtons={template.id === "glassmorphism" || template.id === "arc-style"}
          />
        </div>
      </div>
      <div className="flex flex-1 flex-col p-3">
        <div className="mb-1 flex items-center gap-1">
          <Sparkles className="h-3 w-3 text-violet-500" />
          <span className="text-[10px] font-medium text-violet-600">Pro style</span>
        </div>
        <h4 className="text-sm font-semibold">{template.name}</h4>
        <p className="mt-0.5 line-clamp-2 flex-1 text-[11px] text-muted-foreground">{styleNote}</p>
        <Button
          size="sm"
          variant="outline"
          className="mt-2 h-7 rounded-md text-[11px]"
          disabled={pending || active}
          onClick={(e) => {
            e.stopPropagation();
            onUse();
          }}
        >
          {active ? "Active" : "Apply style"}
        </Button>
      </div>
    </article>
  );
}

export function IdentityTemplatePicker({
  currentTemplateId,
  onApplied,
}: {
  currentTemplateId?: string;
  onApplied?: (theme: Theme) => void;
}) {
  const qc = useQueryClient();
  const scope = useAdminQueryScope();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<IdentityPickerFilter>("all");
  const [category, setCategory] = useState<IdentityPickerCategory>("all");

  const { data: theme } = useQuery({
    queryKey: ["my-theme", scope],
    queryFn: async () => (await api.get<Theme>("/themes")).data,
  });

  const activeId = currentTemplateId ?? theme?.template_id ?? "blank_profile";
  const [selectedId, setSelectedId] = useState(activeId);
  const [confirmTemplate, setConfirmTemplate] = useState<PageTemplate | null>(null);

  useEffect(() => {
    setSelectedId(activeId);
  }, [activeId]);

  const apply = useMutation({
    mutationFn: async (templateId: string) => {
      const { data } = await api.post<ApplyResponse>("/sections/apply-template", {
        template_id: templateId,
      });
      return data;
    },
    onSuccess: (data) => {
      qc.setQueryData(["my-theme", scope], data.theme);
      qc.setQueryData(["profile-sections", scope], data.sections);
      qc.invalidateQueries({ queryKey: ["my-theme"] });
      qc.invalidateQueries({ queryKey: ["profile-sections"] });
      setSelectedId(data.template_id);
      setConfirmTemplate(null);
      onApplied?.(data.theme);
      toast.success("Identity updated");
    },
    onError: (err: { response?: { data?: { error?: string } } }) => {
      toast.error(err.response?.data?.error ?? "Could not apply identity");
    },
  });

  function requestApply(template: PageTemplate) {
    if (activeId === template.id) return;
    setConfirmTemplate(template);
  }

  function confirmSwitch() {
    if (!confirmTemplate) return;
    apply.mutate(confirmTemplate.id);
  }

  const blankTemplate = useMemo(
    () => PAGE_TEMPLATES.find((t) => t.id === "blank_profile"),
    [],
  );

  const featuredTemplates = useMemo(
    () =>
      FEATURED_TEMPLATE_IDS.map((id) => PAGE_TEMPLATES.find((t) => t.id === id)).filter(
        (t): t is PageTemplate => Boolean(t),
      ),
    [],
  );

  const premiumStyles = useMemo(
    () =>
      PREMIUM_STYLE_IDS.map((id) => PAGE_TEMPLATES.find((t) => t.id === id)).filter(
        (t): t is PageTemplate => Boolean(t),
      ),
    [],
  );

  const filteredCategories = useMemo(() => {
    return IDENTITY_PICKER_CATEGORIES.map((cat) => ({
      ...cat,
      templates: cat.templateIds
        .map((id) => PAGE_TEMPLATES.find((t) => t.id === id))
        .filter((t): t is PageTemplate => {
          if (!t) return false;
          if (category !== "all" && category !== cat.id) return false;
          return matchesPickerFilter(t, filter) && matchesPickerSearch(t, search);
        }),
    })).filter((cat) => cat.templates.length > 0);
  }, [category, filter, search]);

  const showFeatured = category === "all" && filter === "all" && !search.trim();

  const categoryTabs: { id: IdentityPickerCategory; label: string }[] = [
    { id: "all", label: "All" },
    ...IDENTITY_PICKER_CATEGORIES.map((c) => ({ id: c.id, label: c.label })),
  ];

  return (
    <>
    <section className="flex h-full min-h-0 flex-col">
      <div className="flex min-h-0 flex-1 flex-col">
        <div className="shrink-0 space-y-3 border-b border-border/60 bg-muted/20 px-4 py-3 md:px-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative min-w-0 flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search templates…"
                  className="h-9 rounded-lg border-border/80 bg-background pl-9 text-sm shadow-sm"
                />
              </div>
              <div className="flex shrink-0 gap-1 rounded-lg border border-border/80 bg-background p-0.5">
                {(["all", "popular", "recommended"] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFilter(f)}
                    className={cn(
                      "rounded-md px-2.5 py-1.5 text-xs font-medium capitalize transition",
                      filter === f
                        ? "bg-foreground text-background"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {f === "all" ? "All" : f}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-1 overflow-x-auto pb-0.5">
              {categoryTabs.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCategory(c.id)}
                  className={cn(
                    "shrink-0 border-b-2 px-2.5 pb-2 text-xs font-medium transition",
                    category === c.id
                      ? "border-primary text-foreground"
                      : "border-transparent text-muted-foreground hover:text-foreground",
                  )}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 md:px-5">
            {apply.isPending && (
              <div className="mb-4 flex items-center gap-2 rounded-lg border border-border bg-muted/30 px-3 py-2.5 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" /> Applying identity…
              </div>
            )}

            {showFeatured && blankTemplate && (
              <div className="mb-8">
                <p className="mb-3 text-xs font-medium text-muted-foreground">Launch templates</p>
                <BlankProfileLaunchCard
                  template={blankTemplate}
                  selected={selectedId === blankTemplate.id}
                  active={activeId === blankTemplate.id}
                  onSelect={() => setSelectedId(blankTemplate.id)}
                  onUse={() => requestApply(blankTemplate)}
                  pending={apply.isPending}
                />
                <p className="mb-3 mt-6 text-xs font-medium text-muted-foreground">Popular identities</p>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {featuredTemplates.map((template) => (
                    <FeaturedCard
                      key={template.id}
                      template={template}
                      selected={selectedId === template.id}
                      active={activeId === template.id}
                      onSelect={() => setSelectedId(template.id)}
                      onUse={() => requestApply(template)}
                      pending={apply.isPending}
                    />
                  ))}
                </div>
              </div>
            )}

            {!showFeatured &&
              blankTemplate &&
              matchesPickerSearch(blankTemplate, search) &&
              matchesPickerFilter(blankTemplate, filter) && (
                <div className="mb-8">
                  <BlankProfileLaunchCard
                    template={blankTemplate}
                    selected={selectedId === blankTemplate.id}
                    active={activeId === blankTemplate.id}
                    onSelect={() => setSelectedId(blankTemplate.id)}
                    onUse={() => requestApply(blankTemplate)}
                    pending={apply.isPending}
                  />
                </div>
              )}

            {filteredCategories.map((cat) => (
              <div key={cat.id} className="mb-8">
                <h3 className="mb-3 text-sm font-semibold tracking-tight">{cat.label}</h3>
                <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {cat.templates.map((template) => (
                    <CompactTemplateCard
                      key={template.id}
                      template={template}
                      selected={selectedId === template.id}
                      active={activeId === template.id}
                      onSelect={() => setSelectedId(template.id)}
                      onUse={() => requestApply(template)}
                      pending={apply.isPending}
                    />
                  ))}
                </div>
              </div>
            ))}

            {filteredCategories.length === 0 && !showFeatured && (
              <div className="rounded-xl border border-dashed border-border py-12 text-center">
                <p className="text-sm text-muted-foreground">No templates match your search.</p>
              </div>
            )}

            {!search.trim() && filter === "all" && category === "all" && (
              <div className="mb-4 border-t border-border/60 pt-8">
                <p className="text-xs font-medium text-violet-600">Premium style presets</p>
                <p className="mt-0.5 text-xs text-muted-foreground">Visual skins on top of any layout</p>
                <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                  {premiumStyles.map((template) => (
                    <PremiumStyleCard
                      key={template.id}
                      template={template}
                      selected={selectedId === template.id}
                      active={activeId === template.id}
                      onSelect={() => setSelectedId(template.id)}
                      onUse={() => requestApply(template)}
                      pending={apply.isPending}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
    </section>

      <Dialog
        open={confirmTemplate !== null}
        onOpenChange={(open) => {
          if (!open && !apply.isPending) setConfirmTemplate(null);
        }}
      >
        <DialogContent className="max-w-md rounded-xl sm:rounded-xl">
          <DialogHeader>
            <DialogTitle>Switch identity template?</DialogTitle>
            <DialogDescription asChild>
              <div className="space-y-3 pt-1 text-left text-sm text-muted-foreground">
                <p>
                  You&apos;re about to switch to{" "}
                  <span className="font-medium text-foreground">{confirmTemplate?.name}</span>.
                </p>
                <p>
                  This will reset your section layout to the new template defaults. Your links and
                  profile info are kept, but section order and blocks may change.
                </p>
              </div>
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              disabled={apply.isPending}
              onClick={() => setConfirmTemplate(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="brand"
              disabled={apply.isPending}
              onClick={confirmSwitch}
            >
              {apply.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Switching…
                </>
              ) : (
                "Switch template"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
