import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SocialIcon } from "@/components/SocialIcon";
import { WhatsAppMessageFields } from "@/components/admin/links/WhatsAppMessageFields";
import { ADD_LINK_PLATFORMS, finalizeAnyLinkUrl, guessLinkFromUrl, slugifyLinkTitle } from "@/lib/link-url-utils";
import { buildLinkUrl, linkInputFromUrl } from "@/lib/contact-urls";
import { isPhoneUrl, phoneDigitsFromUrl, phonePathInput, syncPhoneFieldsFromUrl } from "@/lib/phone-link";
import { PrefixedInput } from "@/components/ui/PrefixedInput";
import { PhoneNumberInput } from "@/components/ui/PhoneNumberInput";
import {
  isWhatsAppUrl,
  parseWhatsAppUrl,
  syncWhatsAppFieldsFromUrl,
} from "@/lib/whatsapp-link";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { Plus, X } from "lucide-react";

type Props = {
  insertAt?: number;
  onCreated: () => void;
  onCancel: () => void;
};

export function AddLinkPanel({ insertAt = 0, onCreated, onCancel }: Props) {
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [useWhatsappMessage, setUseWhatsappMessage] = useState(false);
  const [whatsappMessage, setWhatsappMessage] = useState("");
  const [phoneMode, setPhoneMode] = useState(false);
  const [saving, setSaving] = useState(false);

  const isWhatsApp = !phoneMode && isWhatsAppUrl(buildLinkUrl(url));
  const isPhone = phoneMode || isPhoneUrl(url);

  function applyUrl(raw: string) {
    if (isPhoneUrl(raw) || phoneMode) {
      setPhoneMode(true);
      setUrl(syncPhoneFieldsFromUrl(raw));
      setUseWhatsappMessage(false);
      setWhatsappMessage("");
      if (!title.trim()) setTitle("Call us");
      return;
    }
    setPhoneMode(false);
    const stripped = linkInputFromUrl(raw);
    const wa = syncWhatsAppFieldsFromUrl(stripped);
    if (isWhatsAppUrl(buildLinkUrl(stripped))) {
      setUrl(wa.pathInput);
      setWhatsappMessage(wa.message);
      setUseWhatsappMessage(wa.useMessage);
    } else {
      setUrl(stripped);
      setUseWhatsappMessage(false);
      setWhatsappMessage("");
    }
    const guess = guessLinkFromUrl(finalizeAnyLinkUrl(stripped, { useWhatsappMessage: wa.useMessage, whatsappMessage: wa.message }));
    if (!title.trim()) setTitle(guess.title === "WhatsApp" ? "Chat on WhatsApp" : guess.title);
  }

  function pickPlatform(placeholder: string, name: string, id: string) {
    if (id === "phone") {
      setPhoneMode(true);
      setUrl(phonePathInput(""));
      setUseWhatsappMessage(false);
      setWhatsappMessage("");
      if (!title.trim()) setTitle("Call us");
      return;
    }
    if (id === "whatsapp") {
      setPhoneMode(false);
      setUrl("wa.me/");
      setUseWhatsappMessage(false);
      setWhatsappMessage("");
      if (!title.trim()) setTitle("Chat on WhatsApp");
      return;
    }
    setPhoneMode(false);
    const stripped = linkInputFromUrl(placeholder);
    setUrl(stripped);
    setUseWhatsappMessage(false);
    setWhatsappMessage("");
    if (!title.trim()) setTitle(name === "WhatsApp" ? "Chat on WhatsApp" : name);
  }

  async function submit() {
    const trimmedUrl = finalizeAnyLinkUrl(url.trim(), {
      useWhatsappMessage,
      whatsappMessage,
    });
    const trimmedTitle = title.trim() || guessLinkFromUrl(trimmedUrl).title;
    if (!trimmedUrl) return toast.error("Paste a URL or phone number");
    try {
      new URL(trimmedUrl);
    } catch {
      return toast.error("Invalid URL");
    }
    setSaving(true);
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
      onCreated();
    } catch (err) {
      toast.error((err as { response?: { data?: { error?: string } } }).response?.data?.error ?? "Failed to add link");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mb-4 rounded-2xl border-2 border-brand/30 bg-brand/5 p-5">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="font-semibold">Add link</h3>
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onCancel} aria-label="Close">
          <X className="h-4 w-4" />
        </Button>
      </div>
      <div className="space-y-3">
        {isPhone ? (
          <PhoneNumberInput
            variant="tel"
            value={phoneDigitsFromUrl(url)}
            onChange={(digits) => applyUrl(phonePathInput(digits))}
            onKeyDown={(e) => e.key === "Enter" && submit()}
            placeholder="9876543210"
            className="w-full"
            autoFocus
          />
        ) : isWhatsApp ? (
          <PhoneNumberInput
            variant="whatsapp"
            value={parseWhatsAppUrl(buildLinkUrl(url)).phone}
            onChange={(digits) => applyUrl(`wa.me/${digits}`)}
            onKeyDown={(e) => e.key === "Enter" && !useWhatsappMessage && submit()}
            placeholder="9876543210"
            className="w-full"
            autoFocus
          />
        ) : (
          <PrefixedInput
            prefix="https://"
            value={url}
            onChange={applyUrl}
            onKeyDown={(e) => e.key === "Enter" && !isWhatsApp && submit()}
            placeholder="wa.me/919876543210 or yoursite.com"
            className="w-full"
            autoFocus
          />
        )}
        <Input
          placeholder="Link title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && submit()}
        />
        {isWhatsApp && (
          <WhatsAppMessageFields
            enabled={useWhatsappMessage}
            onEnabledChange={setUseWhatsappMessage}
            message={whatsappMessage}
            onMessageChange={setWhatsappMessage}
          />
        )}
        <div className="flex flex-wrap gap-2">
          {ADD_LINK_PLATFORMS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => pickPlatform(p.placeholder, p.name, p.id)}
              className="inline-flex items-center gap-1.5 rounded-full border bg-card px-3 py-1.5 text-xs font-medium transition hover:border-brand/50 hover:bg-accent"
            >
              <SocialIcon platform={p.id} className="h-3.5 w-3.5" />
              {p.name}
            </button>
          ))}
        </div>
        <div className="flex justify-end gap-2 pt-1">
          <Button variant="ghost" onClick={onCancel}>Cancel</Button>
          <Button onClick={submit} disabled={saving} className="bg-brand text-brand-foreground hover:bg-brand/90">
            {saving ? "Adding…" : <><Plus className="mr-1 h-4 w-4" /> Add link</>}
          </Button>
        </div>
      </div>
    </div>
  );
}
