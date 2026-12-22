import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PrefixedInput } from "@/components/ui/PrefixedInput";
import { PhoneNumberInput } from "@/components/ui/PhoneNumberInput";
import { SocialIcon } from "@/components/SocialIcon";
import { WhatsAppMessageFields } from "@/components/admin/links/WhatsAppMessageFields";
import { AddKindBadge, AddPlacementGuide, placementLabel } from "@/components/admin/links/AddPlacementGuide";
import {
  ADD_CATEGORIES,
  ADD_QUICK_TILES,
  type AddCatalogItem,
  type AddCategoryId,
  catalogForCategory,
  searchCatalog,
} from "@/lib/add-link-catalog";
import {
  ADD_LINK_PLATFORMS,
  finalizeAnyLinkUrl,
  guessLinkFromUrl,
  routePasteInput,
  slugifyLinkTitle,
} from "@/lib/link-url-utils";
import {
  buildLinkUrl,
  buildSocialUrl,
  getSocialUrlConfig,
  linkInputFromUrl,
  socialInputFromUrl,
  socialPlaceholder,
} from "@/lib/contact-urls";
import {
  buildSocialWhatsAppUrl,
  isWhatsAppUrl,
  parseWhatsAppUrl,
  syncWhatsAppFieldsFromUrl,
} from "@/lib/whatsapp-link";
import { isPhoneUrl, phoneDigitsFromUrl, phonePathInput, syncPhoneFieldsFromUrl } from "@/lib/phone-link";
import { digitsOnly } from "@/lib/phone-number";
import { getSocialPlatform } from "@/lib/social-platforms";
import { api, type SocialLink, type User } from "@/lib/api";
import { useAdminQueryScope } from "@/hooks/useAdminQueryScope";
import { contactPrefillEmail, contactPrefillForPlatform } from "@/lib/sync-contact-links";
import type { ContactCardExtras } from "@/lib/contact-card";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { ArrowLeft, Link2, Plus, Search, Share2, Trash2 } from "lucide-react";

type View = "browse" | "link" | "social";

export type AddLinkModalConfig = {
  insertAt?: number;
  startView?: View;
  startSocialPlatform?: string;
  editingSocial?: SocialLink | null;
  startLinkPreset?: { url?: string; title?: string; phoneMode?: boolean };
};

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  config?: AddLinkModalConfig;
  onCreated?: () => void;
};

function isValidBuiltSocialUrl(url: string) {
  if (url.toLowerCase().startsWith("tel:")) {
    return /^tel:\+?\d[\d\s-]{5,}$/i.test(url);
  }
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

export function AddLinkModal({ open, onOpenChange, config = {}, onCreated }: Props) {
  const qc = useQueryClient();
  const scope = useAdminQueryScope();
  const insertAt = config.insertAt ?? 0;
  const editingSocial = config.editingSocial ?? null;

  const { data: profile } = useQuery({
    queryKey: ["my-profile", scope],
    queryFn: async () => (await api.get<User>("/users/profile")).data,
    enabled: open,
  });

  const contactExtras = profile?.contact_card_data as ContactCardExtras | null | undefined;
  const [view, setView] = useState<View>("browse");
  const [category, setCategory] = useState<AddCategoryId>("suggested");
  const [search, setSearch] = useState("");

  const [linkUrl, setLinkUrl] = useState("");
  const [linkTitle, setLinkTitle] = useState("");
  const [phoneMode, setPhoneMode] = useState(false);
  const [useWhatsappMessage, setUseWhatsappMessage] = useState(false);
  const [whatsappMessage, setWhatsappMessage] = useState("");
  const [linkSaving, setLinkSaving] = useState(false);

  const [socialPlatform, setSocialPlatform] = useState("instagram");
  const [socialInput, setSocialInput] = useState("");
  const [socialUseMessage, setSocialUseMessage] = useState(false);
  const [socialMessage, setSocialMessage] = useState("");
  const [socialSaving, setSocialSaving] = useState(false);
  const [socialDeleting, setSocialDeleting] = useState(false);

  const socialUrlConfig = getSocialUrlConfig(socialPlatform);
  const isLinkWhatsApp = !phoneMode && isWhatsAppUrl(buildLinkUrl(linkUrl));
  const isLinkPhone = phoneMode || isPhoneUrl(linkUrl);
  const isSocialWhatsApp = socialPlatform === "whatsapp";

  function resetState() {
    setView("browse");
    setCategory("suggested");
    setSearch("");
    setLinkUrl("");
    setLinkTitle("");
    setPhoneMode(false);
    setUseWhatsappMessage(false);
    setWhatsappMessage("");
    setSocialPlatform("instagram");
    setSocialInput("");
    setSocialUseMessage(false);
    setSocialMessage("");
  }

  function loadSocialFromRecord(social: SocialLink) {
    setSocialPlatform(social.platform);
    if (social.platform === "whatsapp") {
      const wa = syncWhatsAppFieldsFromUrl(social.url);
      setSocialInput(parseWhatsAppUrl(social.url).phone);
      setSocialMessage(wa.message);
      setSocialUseMessage(wa.useMessage);
      return;
    }
    if (social.platform === "phone") {
      setSocialInput(phoneDigitsFromUrl(social.url));
      setSocialUseMessage(false);
      setSocialMessage("");
      return;
    }
    setSocialInput(socialInputFromUrl(social.platform, social.url));
    setSocialUseMessage(false);
    setSocialMessage("");
  }

  function applyOpenConfig() {
    if (editingSocial) {
      setView("social");
      loadSocialFromRecord(editingSocial);
      return;
    }
    if (config.startView === "social" && config.startSocialPlatform) {
      setView("social");
      setSocialPlatform(config.startSocialPlatform);
      const prefill = contactExtras
        ? contactPrefillForPlatform(contactExtras, config.startSocialPlatform)
        : undefined;
      setSocialInput(prefill ?? "");
      setSocialUseMessage(false);
      setSocialMessage("");
      return;
    }
    if (config.startView === "link") {
      setView("link");
      setPhoneMode(Boolean(config.startLinkPreset?.phoneMode));
      const presetUrl = config.startLinkPreset?.url ?? "";
      if (presetUrl.startsWith("mailto:") && contactExtras) {
        const email = contactPrefillEmail(contactExtras);
        setLinkUrl(email ? `mailto:${email}` : presetUrl);
      } else if (/maps/i.test(presetUrl) && contactExtras) {
        const maps = contactPrefillForPlatform(contactExtras, "maps");
        setLinkUrl(maps ?? presetUrl);
      } else {
        setLinkUrl(presetUrl);
      }
      setLinkTitle(config.startLinkPreset?.title ?? "");
      setUseWhatsappMessage(false);
      setWhatsappMessage("");
      return;
    }
    setView(config.startView ?? "browse");
  }

  useEffect(() => {
    if (!open) {
      resetState();
      return;
    }
    resetState();
    applyOpenConfig();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- apply config when modal opens
  }, [open, editingSocial?.id, config.startView, config.startSocialPlatform, config.startLinkPreset?.url]);

  const browseItems = useMemo(() => {
    const q = search.trim();
    if (q.length > 2 && (q.includes(".") || q.includes("/") || q.startsWith("tel:"))) {
      return catalogForCategory(category, "");
    }
    if (q.length > 1) {
      const global = searchCatalog(q);
      if (global.length) {
        if (category === "icons") return global.filter((i) => i.kind === "social");
        if (category === "buttons") return global.filter((i) => i.kind === "link");
        return global;
      }
    }
    return catalogForCategory(category, search);
  }, [category, search]);

  const iconItems = useMemo(() => browseItems.filter((i) => i.kind === "social"), [browseItems]);
  const buttonItems = useMemo(() => browseItems.filter((i) => i.kind === "link"), [browseItems]);
  const placementHighlight =
    category === "icons" ? "social" : category === "buttons" ? "link" : ("both" as const);

  function renderCatalogItem(item: AddCatalogItem) {
    return (
      <li key={item.id}>
        <button
          type="button"
          onClick={() => selectCatalogItem(item)}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition hover:bg-accent"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-muted">
            {item.platformId ? (
              <SocialIcon platform={item.platformId} className="h-5 w-5" />
            ) : (
              <Link2 className="h-5 w-5 text-muted-foreground" />
            )}
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-2">
              <span className="font-medium">{item.name}</span>
              <AddKindBadge kind={item.kind} />
            </span>
            <span className="block truncate text-sm text-muted-foreground">{item.description}</span>
            <span className="block text-[11px] text-muted-foreground/80">{placementLabel(item.kind)}</span>
          </span>
        </button>
      </li>
    );
  }

  function openLinkForm(platformId?: string) {
    setView("link");
    if (platformId === "phone") {
      setPhoneMode(true);
      setLinkUrl(phonePathInput(""));
      if (!linkTitle.trim()) setLinkTitle("Call us");
      return;
    }
    setPhoneMode(false);
    if (platformId === "whatsapp") {
      // Empty wa.me shell — do not seed demo digits (wa.me/1234567890 → fake +1).
      setLinkUrl("wa.me/");
      setUseWhatsappMessage(false);
      setWhatsappMessage("");
      if (!linkTitle.trim()) setLinkTitle("Chat on WhatsApp");
      return;
    }
    if (platformId) {
      const pick = ADD_LINK_PLATFORMS.find((p) => p.id === platformId);
      if (pick) {
        setLinkUrl(linkInputFromUrl(pick.placeholder));
        if (!linkTitle.trim()) {
          setLinkTitle(pick.name === "WhatsApp" ? "Chat on WhatsApp" : pick.name);
        }
      }
    }
  }

  function openSocialForm(platformId: string) {
    setView("social");
    setSocialPlatform(platformId);
    setSocialInput("");
    setSocialUseMessage(false);
    setSocialMessage("");
  }

  function applyLinkUrl(raw: string) {
    if (isPhoneUrl(raw) || phoneMode) {
      setPhoneMode(true);
      setLinkUrl(syncPhoneFieldsFromUrl(raw));
      setUseWhatsappMessage(false);
      setWhatsappMessage("");
      if (!linkTitle.trim()) setLinkTitle("Call us");
      return;
    }
    setPhoneMode(false);
    const stripped = linkInputFromUrl(raw);
    const wa = syncWhatsAppFieldsFromUrl(stripped);
    if (isWhatsAppUrl(buildLinkUrl(stripped))) {
      setLinkUrl(wa.pathInput);
      setWhatsappMessage(wa.message);
      setUseWhatsappMessage(wa.useMessage);
    } else {
      setLinkUrl(stripped);
      setUseWhatsappMessage(false);
      setWhatsappMessage("");
    }
    const guess = guessLinkFromUrl(
      finalizeAnyLinkUrl(stripped, { useWhatsappMessage: wa.useMessage, whatsappMessage: wa.message }),
    );
    if (!linkTitle.trim()) {
      setLinkTitle(guess.title === "WhatsApp" ? "Chat on WhatsApp" : guess.title);
    }
  }

  function applySocialInput(raw: string) {
    if (isSocialWhatsApp) {
      if (raw.includes("wa.me") || raw.includes("whatsapp")) {
        const wa = syncWhatsAppFieldsFromUrl(raw);
        setSocialInput(digitsOnly(wa.pathInput));
        setSocialMessage(wa.message);
        setSocialUseMessage(wa.useMessage);
        return;
      }
      setSocialInput(digitsOnly(raw));
      return;
    }
    if (socialPlatform === "phone") {
      setSocialInput(digitsOnly(raw));
      return;
    }
    setSocialInput(socialInputFromUrl(socialPlatform, raw));
  }

  function handleSearchKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key !== "Enter") return;
    const route = routePasteInput(search);
    if (route?.kind === "social") {
      openSocialForm(route.platformId);
      applySocialInput(route.input);
      return;
    }
    if (route?.kind === "link") {
      openLinkForm(route.platformId);
      applyLinkUrl(route.url);
      if (route.title) setLinkTitle(route.title);
      return;
    }
    if (search.trim()) {
      const items = searchCatalog(search);
      if (items.length === 1) {
        selectCatalogItem(items[0]);
      }
    }
  }

  function selectCatalogItem(item: AddCatalogItem) {
    if (item.kind === "social" && item.platformId) {
      openSocialForm(item.platformId);
      return;
    }
    if (item.kind === "link") {
      openLinkForm(item.platformId);
      if (item.platformId === "phone" && !linkTitle.trim()) setLinkTitle("Call us");
      if (item.id === "email-link") setLinkUrl("mailto:");
      else if (item.platformId === "maps") {
        const maps = contactExtras ? contactPrefillForPlatform(contactExtras, "maps") : undefined;
        if (maps) setLinkUrl(linkInputFromUrl(maps));
      } else if (item.platformId && item.platformId !== "phone" && item.platformId !== "whatsapp") {
        const pick = ADD_LINK_PLATFORMS.find((p) => p.id === item.platformId);
        if (pick) setLinkUrl(linkInputFromUrl(pick.placeholder));
        if (!linkTitle.trim()) setLinkTitle(item.name.replace(/ button$/i, ""));
      }
      return;
    }
  }

  function handleQuickTile(tileId: string) {
    const tile = ADD_QUICK_TILES.find((t) => t.id === tileId);
    if (!tile) return;
    if (tile.action === "category" && tile.category) {
      setCategory(tile.category);
      setView("browse");
      return;
    }
    if (tile.action === "social" && tile.platformId) {
      openSocialForm(tile.platformId);
      return;
    }
    if (tile.action === "link") {
      openLinkForm(tile.platformId);
    }
  }

  async function submitLink() {
    const trimmedUrl = finalizeAnyLinkUrl(linkUrl.trim(), {
      useWhatsappMessage,
      whatsappMessage,
    });
    const trimmedTitle = linkTitle.trim() || guessLinkFromUrl(trimmedUrl).title;
    if (!trimmedUrl) return toast.error("Paste a URL or phone number");
    try {
      new URL(trimmedUrl);
    } catch {
      return toast.error("Invalid URL");
    }
    setLinkSaving(true);
    try {
      const { data: created } = await api.post<{ id: string }>("/links", {
        title: trimmedTitle,
        url: trimmedUrl,
        slug: slugifyLinkTitle(trimmedTitle),
      });
      const { data: all } = await api.get<{ id: string }[]>("/links");
      const ids = all.map((l) => l.id).filter((id) => id !== created.id);
      ids.splice(insertAt, 0, created.id);
      await api.post("/links/reorder", { ids });
      toast.success("Link added");
      qc.invalidateQueries({ queryKey: ["links"] });
      onCreated?.();
      onOpenChange(false);
    } catch (err) {
      toast.error(
        (err as { response?: { data?: { error?: string } } }).response?.data?.error ?? "Failed to add link",
      );
    } finally {
      setLinkSaving(false);
    }
  }

  async function submitSocial() {
    const built =
      socialPlatform === "whatsapp"
        ? buildSocialWhatsAppUrl(socialInput, socialUseMessage, socialMessage)
        : buildSocialUrl(socialPlatform, socialInput);
    if (!built || !isValidBuiltSocialUrl(built)) {
      return toast.error("Enter a valid username or number");
    }
    setSocialSaving(true);
    try {
      if (editingSocial) {
        await api.put(`/socials/${editingSocial.id}`, { platform: socialPlatform, url: built });
        toast.success("Social icon updated");
      } else {
        await api.post("/socials", { platform: socialPlatform, url: built });
        toast.success("Social icon added");
      }
      qc.invalidateQueries({ queryKey: ["socials"] });
      qc.invalidateQueries({ queryKey: ["socials-preview"] });
      onCreated?.();
      onOpenChange(false);
    } catch (err) {
      toast.error(
        (err as { response?: { data?: { error?: string } } }).response?.data?.error ??
          `Failed to ${editingSocial ? "update" : "add"} social icon`,
      );
    } finally {
      setSocialSaving(false);
    }
  }

  async function deleteSocial() {
    if (!editingSocial) return;
    setSocialDeleting(true);
    try {
      await api.delete(`/socials/${editingSocial.id}`);
      toast.success("Social icon removed");
      qc.invalidateQueries({ queryKey: ["socials"] });
      qc.invalidateQueries({ queryKey: ["socials-preview"] });
      onCreated?.();
      onOpenChange(false);
    } catch (err) {
      toast.error(
        (err as { response?: { data?: { error?: string } } }).response?.data?.error ?? "Failed to remove social icon",
      );
    } finally {
      setSocialDeleting(false);
    }
  }

  const socialPlatformMeta = getSocialPlatform(socialPlatform);
  const socialFormTitle = editingSocial
    ? `Edit ${socialPlatformMeta?.name ?? "social"} icon`
    : `Add ${socialPlatformMeta?.name ?? "social"} icon`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-[min(90vh,620px)] w-[calc(100%-2rem)] max-w-3xl flex-col gap-0 overflow-hidden p-0 sm:rounded-2xl">
        <DialogHeader className="shrink-0 space-y-0 border-b px-5 py-4 pr-12">
          <DialogTitle className="text-left text-xl font-semibold">Add</DialogTitle>
          {view === "browse" && (
            <div className="relative mt-3">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={handleSearchKeyDown}
                placeholder="Paste or search a link"
                className="h-11 rounded-xl pl-9"
                autoFocus
              />
            </div>
          )}
          {view !== "browse" && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="mt-2 w-fit gap-1 px-0 text-muted-foreground hover:text-foreground"
              onClick={() => setView("browse")}
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>
          )}
        </DialogHeader>

        {view === "browse" && (
          <div className="flex min-h-0 flex-1 flex-col sm:flex-row">
            <nav className="flex shrink-0 gap-1 overflow-x-auto border-b p-2 sm:w-44 sm:flex-col sm:overflow-x-visible sm:border-b-0 sm:border-r sm:p-3">
              {ADD_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={cn(
                    "shrink-0 rounded-lg px-3 py-2 text-left text-sm font-medium transition",
                    category === cat.id
                      ? "bg-brand/10 text-brand"
                      : "text-muted-foreground hover:bg-accent hover:text-foreground",
                  )}
                >
                  {cat.label}
                </button>
              ))}
            </nav>

            <div className="flex min-h-0 flex-1 flex-col overflow-y-auto p-4 sm:p-5">
              <AddPlacementGuide highlight={placementHighlight} className="mb-4 shrink-0" />

              {category === "suggested" && !search.trim() && (
                <div className="mb-5 grid shrink-0 grid-cols-2 gap-2 sm:grid-cols-4">
                  {ADD_QUICK_TILES.map((tile) => (
                    <button
                      key={tile.id}
                      type="button"
                      onClick={() => handleQuickTile(tile.id)}
                      className="flex flex-col items-start gap-1 rounded-xl border bg-card p-3 text-left transition hover:border-brand/40 hover:bg-accent/50"
                    >
                      <span className="flex w-full items-start justify-between gap-1">
                        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted">
                          {tile.action === "social" && tile.platformId ? (
                            <SocialIcon platform={tile.platformId} className="h-4 w-4" />
                          ) : tile.action === "link" && tile.platformId ? (
                            <SocialIcon platform={tile.platformId} className="h-4 w-4" />
                          ) : tile.label === "Link" ? (
                            <Link2 className="h-4 w-4" />
                          ) : (
                            <Share2 className="h-4 w-4" />
                          )}
                        </span>
                        <AddKindBadge kind={tile.kind} />
                      </span>
                      <span className="text-sm font-semibold">{tile.label}</span>
                      <span className="text-xs text-muted-foreground">{tile.description}</span>
                    </button>
                  ))}
                </div>
              )}

              {browseItems.length > 0 && (
                <div className="min-h-0 flex-1 space-y-5">
                  {category === "icons" && (
                    <ul className="space-y-1">{browseItems.map(renderCatalogItem)}</ul>
                  )}
                  {category === "buttons" && (
                    <ul className="space-y-1">{browseItems.map(renderCatalogItem)}</ul>
                  )}
                  {category === "suggested" && (
                    <>
                      {iconItems.length > 0 && (
                        <section>
                          <h3 className="mb-1 px-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                            Icons · below your bio
                          </h3>
                          <ul className="space-y-1">{iconItems.map(renderCatalogItem)}</ul>
                        </section>
                      )}
                      {buttonItems.length > 0 && (
                        <section>
                          <h3 className="mb-1 px-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                            Buttons · links list
                          </h3>
                          <ul className="space-y-1">{buttonItems.map(renderCatalogItem)}</ul>
                        </section>
                      )}
                    </>
                  )}
                </div>
              )}
              {browseItems.length === 0 && (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  No matches. Paste a URL above or try another category.
                </p>
              )}
            </div>
          </div>
        )}

        {view === "link" && (
          <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-5">
            <div className="grid gap-4 sm:grid-cols-[1fr_minmax(140px,180px)] sm:items-start">
              <div>
                <div className="mb-1 flex items-center gap-2">
                  <h3 className="font-semibold">Add link button</h3>
                  <AddKindBadge kind="link" />
                </div>
                <p className="text-sm text-muted-foreground">{placementLabel("link")}</p>
              </div>
              <AddPlacementGuide highlight="link" className="hidden sm:block" />
            </div>
            {isLinkPhone ? (
              <PhoneNumberInput
                variant="tel"
                value={phoneDigitsFromUrl(linkUrl)}
                onChange={(digits) => applyLinkUrl(phonePathInput(digits))}
                onKeyDown={(e) => e.key === "Enter" && submitLink()}
                placeholder="9876543210"
                className="w-full"
                autoFocus
              />
            ) : isLinkWhatsApp ? (
              <PhoneNumberInput
                variant="whatsapp"
                value={parseWhatsAppUrl(buildLinkUrl(linkUrl)).phone}
                onChange={(digits) => applyLinkUrl(`wa.me/${digits}`)}
                onKeyDown={(e) => e.key === "Enter" && !useWhatsappMessage && submitLink()}
                placeholder="9876543210"
                className="w-full"
                autoFocus
              />
            ) : (
              <PrefixedInput
                prefix="https://"
                value={linkUrl}
                onChange={applyLinkUrl}
                onKeyDown={(e) => e.key === "Enter" && !isLinkWhatsApp && submitLink()}
                placeholder="wa.me/919876543210 or yoursite.com"
                className="w-full"
                autoFocus
              />
            )}
            <Input
              placeholder="Link title"
              value={linkTitle}
              onChange={(e) => setLinkTitle(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && submitLink()}
            />
            {isLinkWhatsApp && (
              <WhatsAppMessageFields
                enabled={useWhatsappMessage}
                onEnabledChange={setUseWhatsappMessage}
                message={whatsappMessage}
                onMessageChange={setWhatsappMessage}
              />
            )}
            <div className="mt-auto flex justify-end gap-2 pt-2">
              <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
              <Button
                onClick={submitLink}
                disabled={linkSaving}
                className="bg-brand text-brand-foreground hover:bg-brand/90"
              >
                {linkSaving ? "Adding…" : (
                  <>
                    <Plus className="mr-1 h-4 w-4" />
                    Add link
                  </>
                )}
              </Button>
            </div>
          </div>
        )}

        {view === "social" && (
          <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-5">
            <div className="grid gap-4 sm:grid-cols-[1fr_minmax(140px,180px)] sm:items-start">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">
                  <SocialIcon platform={socialPlatform} className="h-5 w-5" />
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold">{socialFormTitle}</h3>
                    <AddKindBadge kind="social" />
                  </div>
                  <p className="text-sm text-muted-foreground">{placementLabel("social")}</p>
                </div>
              </div>
              <AddPlacementGuide highlight="social" className="hidden sm:block" />
            </div>
            {socialPlatform === "whatsapp" ? (
              <PhoneNumberInput
                variant="whatsapp"
                value={socialInput}
                onChange={applySocialInput}
                onKeyDown={(e) => e.key === "Enter" && !socialUseMessage && submitSocial()}
                placeholder="9876543210"
                className="w-full"
                autoFocus
              />
            ) : socialPlatform === "phone" ? (
              <PhoneNumberInput
                variant="tel"
                value={socialInput}
                onChange={applySocialInput}
                onKeyDown={(e) => e.key === "Enter" && submitSocial()}
                placeholder="9876543210"
                className="w-full"
                autoFocus
              />
            ) : socialUrlConfig ? (
              <PrefixedInput
                prefix={socialUrlConfig.prefix}
                value={socialInput}
                onChange={applySocialInput}
                onKeyDown={(e) => e.key === "Enter" && !isSocialWhatsApp && submitSocial()}
                placeholder={socialUrlConfig.placeholder}
                className="w-full"
                autoFocus
              />
            ) : (
              <Input
                value={socialInput}
                onChange={(e) => applySocialInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && submitSocial()}
                placeholder={socialPlaceholder(socialPlatform)}
                autoFocus
              />
            )}
            {isSocialWhatsApp && (
              <WhatsAppMessageFields
                enabled={socialUseMessage}
                onEnabledChange={setSocialUseMessage}
                message={socialMessage}
                onMessageChange={setSocialMessage}
              />
            )}
            <div className="mt-auto flex items-center justify-between gap-2 pt-2">
              {editingSocial ? (
                <Button
                  type="button"
                  variant="ghost"
                  className="text-destructive hover:text-destructive"
                  onClick={deleteSocial}
                  disabled={socialDeleting || socialSaving}
                >
                  <Trash2 className="mr-1 h-4 w-4" />
                  {socialDeleting ? "Removing…" : "Remove"}
                </Button>
              ) : (
                <span />
              )}
              <div className="flex gap-2">
                <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
                <Button
                  onClick={submitSocial}
                  disabled={socialSaving || socialDeleting}
                  className="bg-brand text-brand-foreground hover:bg-brand/90"
                >
                  {socialSaving ? "Saving…" : (
                    <>
                      <Plus className="mr-1 h-4 w-4" />
                      {editingSocial ? "Save" : "Add icon"}
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
