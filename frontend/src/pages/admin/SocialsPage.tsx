import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, type SocialLink } from "@/lib/api";
import { getSocialPlatform } from "@/lib/social-platforms";
import {
  buildSocialUrl,
  getSocialUrlConfig,
  socialInputFromUrl,
  socialPlaceholder,
} from "@/lib/contact-urls";
import {
  buildSocialWhatsAppUrl,
  syncWhatsAppFieldsFromUrl,
} from "@/lib/whatsapp-link";
import { SocialIcon } from "@/components/SocialIcon";
import { PlatformSelect } from "@/components/admin/PlatformSelect";
import { WhatsAppMessageFields } from "@/components/admin/links/WhatsAppMessageFields";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PrefixedInput } from "@/components/ui/PrefixedInput";
import { PhoneNumberInput } from "@/components/ui/PhoneNumberInput";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Trash2, GripVertical } from "lucide-react";
import {
  DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { digitsOnly } from "@/lib/phone-number";
import { phoneDigitsFromUrl } from "@/lib/phone-link";
import { parseWhatsAppUrl } from "@/lib/whatsapp-link";

type WhatsAppOptions = { useMessage: boolean; message: string };

function isValidBuiltUrl(url: string) {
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

function buildSocialFinalUrl(platformId: string, input: string, whatsapp?: WhatsAppOptions) {
  if (platformId === "whatsapp") {
    return buildSocialWhatsAppUrl(input, whatsapp?.useMessage ?? false, whatsapp?.message ?? "");
  }
  return buildSocialUrl(platformId, input);
}

export default function SocialsPage() {
  const qc = useQueryClient();
  const [items, setItems] = useState<SocialLink[]>([]);
  const [platform, setPlatform] = useState("instagram");
  const [url, setUrl] = useState("");
  const [useWhatsappMessage, setUseWhatsappMessage] = useState(false);
  const [whatsappMessage, setWhatsappMessage] = useState("");

  const urlConfig = getSocialUrlConfig(platform);
  const isWhatsApp = platform === "whatsapp";
  const isPhone = platform === "phone";

  const { data } = useQuery({
    queryKey: ["socials"],
    queryFn: async () => {
      const { data } = await api.get<SocialLink[]>("/socials");
      return data;
    },
  });
  useEffect(() => { if (data) setItems(data); }, [data]);

  const reorderMut = useMutation({
    mutationFn: async (next: SocialLink[]) => {
      await api.post("/socials/reorder", { ids: next.map((s) => s.id) });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["socials"] }),
  });

  const sensors = useSensors(useSensor(PointerSensor), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));

  function onDragEnd(e: DragEndEvent) {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const oldIdx = items.findIndex((i) => i.id === active.id);
    const newIdx = items.findIndex((i) => i.id === over.id);
    const next = arrayMove(items, oldIdx, newIdx);
    setItems(next);
    reorderMut.mutate(next);
  }

  function resetWhatsAppFields() {
    setUseWhatsappMessage(false);
    setWhatsappMessage("");
  }

  async function add() {
    const built = buildSocialFinalUrl(platform, url, {
      useMessage: useWhatsappMessage,
      message: whatsappMessage,
    });
    if (!built || !isValidBuiltUrl(built)) return toast.error("Enter a valid username or number");
    try {
      await api.post("/socials", { platform, url: built });
      setUrl("");
      resetWhatsAppFields();
      toast.success("Social link saved");
      qc.invalidateQueries({ queryKey: ["socials"] });
    } catch (err) {
      toast.error((err as { response?: { data?: { error?: string } } }).response?.data?.error ?? "Failed to save social link");
    }
  }

  async function del(id: string) {
    await api.delete(`/socials/${id}`);
    toast.success("Social link deleted");
    qc.invalidateQueries({ queryKey: ["socials"] });
  }

  async function toggle(id: string, active: boolean) {
    await api.put(`/socials/${id}`, { active });
    toast.success("Social link saved");
    qc.invalidateQueries({ queryKey: ["socials"] });
  }

  async function updateUrl(id: string, platformId: string, input: string, whatsapp?: WhatsAppOptions) {
    const built = buildSocialFinalUrl(platformId, input, whatsapp);
    if (!built || !isValidBuiltUrl(built)) return;
    const item = items.find((s) => s.id === id);
    if (!item || item.url === built) return;
    try {
      await api.put(`/socials/${id}`, { url: built });
      qc.invalidateQueries({ queryKey: ["socials"] });
      toast.success("Social link updated");
    } catch (err) {
      toast.error((err as { response?: { data?: { error?: string } } }).response?.data?.error ?? "Failed to update social link");
    }
  }

  return (
    <div>
      <h1 className="mb-6 text-3xl font-bold tracking-tight">Social icons</h1>
      <p className="mb-4 text-sm text-muted-foreground">Drag to reorder how icons appear on your public profile.</p>
      <Card className="p-6">
        <h2 className="mb-4 text-lg font-semibold">Add a platform</h2>
        <div className="space-y-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <PlatformSelect
              value={platform}
              onChange={(id) => {
                setPlatform(id);
                setUrl("");
                resetWhatsAppFields();
              }}
              className="sm:min-w-[200px]"
            />
            <div className="min-w-0 flex-1">
              {isWhatsApp ? (
                <PhoneNumberInput
                  variant="whatsapp"
                  value={digitsOnly(url)}
                  onChange={setUrl}
                  placeholder="9876543210"
                />
              ) : isPhone ? (
                <PhoneNumberInput
                  variant="tel"
                  value={digitsOnly(url)}
                  onChange={setUrl}
                  placeholder="9876543210"
                />
              ) : urlConfig ? (
                <PrefixedInput
                  prefix={urlConfig.prefix}
                  value={url}
                  onChange={(v) => setUrl(socialInputFromUrl(platform, v))}
                  placeholder={socialPlaceholder(platform)}
                />
              ) : (
                <Input
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://…"
                />
              )}
            </div>
            <Button onClick={add} className="bg-brand shrink-0 text-brand-foreground hover:bg-brand/90">Add</Button>
          </div>
          {isWhatsApp && (
            <WhatsAppMessageFields
              enabled={useWhatsappMessage}
              onEnabledChange={setUseWhatsappMessage}
              message={whatsappMessage}
              onMessageChange={setWhatsappMessage}
            />
          )}
        </div>
      </Card>
      <div className="mt-6 space-y-2">
        {items.length === 0 ? (
          <p className="py-12 text-center text-sm text-muted-foreground">No social icons added.</p>
        ) : (
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
            <SortableContext items={items.map((i) => i.id)} strategy={verticalListSortingStrategy}>
              {items.map((s) => (
                <SortableSocial
                  key={s.id}
                  social={s}
                  onDelete={() => del(s.id)}
                  onToggle={(v) => toggle(s.id, v)}
                  onUrlSave={(input, whatsapp) => updateUrl(s.id, s.platform, input, whatsapp)}
                />
              ))}
            </SortableContext>
          </DndContext>
        )}
      </div>
    </div>
  );
}

function SortableSocial({ social, onDelete, onToggle, onUrlSave }: {
  social: SocialLink;
  onDelete: () => void;
  onToggle: (v: boolean) => void;
  onUrlSave: (input: string, whatsapp?: WhatsAppOptions) => void;
}) {
  const meta = getSocialPlatform(social.platform);
  const urlConfig = getSocialUrlConfig(social.platform);
  const isWhatsApp = social.platform === "whatsapp";
  const isPhone = social.platform === "phone";

  const [input, setInput] = useState(() => {
    if (isWhatsApp) return parseWhatsAppUrl(social.url).phone;
    if (isPhone) return phoneDigitsFromUrl(social.url);
    return socialInputFromUrl(social.platform, social.url);
  });
  const [useWhatsappMessage, setUseWhatsappMessage] = useState(() => {
    if (!isWhatsApp) return false;
    return syncWhatsAppFieldsFromUrl(social.url).useMessage;
  });
  const [whatsappMessage, setWhatsappMessage] = useState(() => {
    if (!isWhatsApp) return "";
    return syncWhatsAppFieldsFromUrl(social.url).message;
  });

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: social.id });
  const style = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.5 : 1 };

  useEffect(() => {
    if (isWhatsApp) {
      const wa = syncWhatsAppFieldsFromUrl(social.url);
      setInput(parseWhatsAppUrl(social.url).phone);
      setWhatsappMessage(wa.message);
      setUseWhatsappMessage(wa.useMessage);
    } else if (isPhone) {
      setInput(phoneDigitsFromUrl(social.url));
      setWhatsappMessage("");
      setUseWhatsappMessage(false);
    } else {
      setInput(socialInputFromUrl(social.platform, social.url));
      setWhatsappMessage("");
      setUseWhatsappMessage(false);
    }
  }, [social.platform, social.url, isWhatsApp, isPhone]);

  function commit(overrides?: Partial<WhatsAppOptions>) {
    const useMsg = overrides?.useMessage ?? useWhatsappMessage;
    const msg = overrides?.message ?? whatsappMessage;
    onUrlSave(input, isWhatsApp ? { useMessage: useMsg, message: msg } : undefined);
  }

  const previewUrl =
    buildSocialFinalUrl(social.platform, input, isWhatsApp ? { useMessage: useWhatsappMessage, message: whatsappMessage } : undefined) ||
    social.url;

  return (
    <Card ref={setNodeRef} style={style} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start">
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <button {...attributes} {...listeners} className="mt-1 cursor-grab touch-none text-muted-foreground" aria-label="Drag">
          <GripVertical className="h-5 w-5" />
        </button>
        <SocialIcon platform={social.platform} className="mt-1 h-6 w-6 shrink-0" />
        <div className="min-w-0 flex-1 space-y-2">
          <div className="font-medium">{meta?.name ?? social.platform}</div>
          {isWhatsApp ? (
            <PhoneNumberInput
              variant="whatsapp"
              value={input}
              onChange={setInput}
              onBlur={() => commit()}
              placeholder="9876543210"
            />
          ) : isPhone ? (
            <PhoneNumberInput
              variant="tel"
              value={input}
              onChange={setInput}
              onBlur={() => commit()}
              placeholder="9876543210"
            />
          ) : urlConfig ? (
            <PrefixedInput
              prefix={urlConfig.prefix}
              value={input}
              onChange={(v) => setInput(socialInputFromUrl(social.platform, v))}
              onBlur={() => commit()}
              placeholder={socialPlaceholder(social.platform)}
            />
          ) : (
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onBlur={() => commit()}
              placeholder="https://…"
            />
          )}
          {isWhatsApp && (
            <WhatsAppMessageFields
              enabled={useWhatsappMessage}
              onEnabledChange={(v) => {
                setUseWhatsappMessage(v);
                commit({ useMessage: v });
              }}
              message={whatsappMessage}
              onMessageChange={setWhatsappMessage}
              onBlur={() => commit()}
            />
          )}
          <p className="truncate text-[10px] text-muted-foreground">{previewUrl}</p>
        </div>
      </div>
      <div className="flex shrink-0 items-center justify-end gap-2 sm:pl-2 sm:pt-1">
        <Label className="text-xs">Active</Label>
        <Switch checked={social.active} onCheckedChange={onToggle} />
        <Button variant="ghost" size="icon" onClick={onDelete}><Trash2 className="h-4 w-4 text-destructive" /></Button>
      </div>
    </Card>
  );
}
