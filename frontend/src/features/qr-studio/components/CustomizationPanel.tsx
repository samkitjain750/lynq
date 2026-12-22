import { useEffect, useRef } from "react";
import { ImagePlus, Trash2, Upload } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { api, publicContactVcardUrl, resolveMediaUrl, type User } from "@/lib/api";
import { useAdminQueryScope } from "@/hooks/useAdminQueryScope";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { BODY_STYLES, EYE_BALLS, EYE_FRAMES, LOGO_PADDING_PRESETS, LOGO_SHAPES } from "../lib/build-options";
import { compressLogoDataUrl } from "../lib/compress-logo";
import { PRESET_LIST } from "../lib/presets";
import { useQrStudioStore } from "../store";
import type { QrContentType } from "../types";
import { StyleGrid, StyleThumb } from "./StyleGrid";

const CONTENT_TYPES: { id: QrContentType; label: string }[] = [
  { id: "url", label: "URL" },
  { id: "vcard", label: "Contact Card" },
  { id: "phone", label: "Phone" },
  { id: "email", label: "Email" },
  { id: "whatsapp", label: "WhatsApp" },
];

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs text-[#083060]/55">{label}</Label>
      {children}
    </div>
  );
}

export function CustomizationPanel() {
  const store = useQrStudioStore();
  const fileRef = useRef<HTMLInputElement>(null);
  const scope = useAdminQueryScope();

  const { data: profile } = useQuery({
    queryKey: ["my-profile", scope],
    queryFn: async () => (await api.get<User>("/users/profile")).data,
  });

  useEffect(() => {
    if (!profile?.username) return;
    if (store.contentType !== "vcard") return;
    const vcf = publicContactVcardUrl(profile.username);
    if (store.fields.vcardUrl !== vcf) {
      store.patchFields({ vcardUrl: vcf });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.username, store.contentType]);

  function onLogoFile(file: File | null) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        store.setLogo(await compressLogoDataUrl(String(reader.result)));
      } catch {
        store.setLogo(String(reader.result));
      }
    };
    reader.readAsDataURL(file);
  }

  async function useProfileLogo() {
    const src = resolveMediaUrl(profile?.avatar_url);
    if (!src) return;
    try {
      const res = await fetch(src, { credentials: "include" });
      const blob = await res.blob();
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          store.setLogo(await compressLogoDataUrl(String(reader.result)));
        } catch {
          store.setLogo(String(reader.result));
        }
      };
      reader.readAsDataURL(blob);
    } catch {
      try {
        store.setLogo(await compressLogoDataUrl(src));
      } catch {
        store.setLogo(src);
      }
    }
  }

  return (
    <div className="flex flex-col pb-10">
      <div className="mb-5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#083060]/55">
          Content
        </p>
        <h2 className="mt-1 text-lg font-semibold tracking-tight text-[#083060]">Customize</h2>
      </div>

      <div className="mb-4 flex flex-wrap gap-1.5">
        {CONTENT_TYPES.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => store.setContentType(t.id)}
            className={
              store.contentType === t.id
                ? "rounded-full bg-[#083060] px-3 py-1.5 text-[11px] font-semibold text-white"
                : "rounded-full bg-white px-3 py-1.5 text-[11px] font-medium text-[#083060]/55 ring-1 ring-[#083060]/08"
            }
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="mb-5 space-y-3">
        <ContentFields profile={profile} />

        <div className="rounded-2xl bg-white p-3.5 ring-1 ring-[#083060]/08">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-[#083060]">Dynamic QR</p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-[#083060]/55">
                Generate saves to My QR codes so you can update the destination and view scan
                analytics.
              </p>
            </div>
            <Switch checked={store.isDynamic} onCheckedChange={store.setIsDynamic} />
          </div>
        </div>
      </div>

      <div className="mb-3 h-px bg-[#083060]/08" />

      <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#083060]/55">
        Appearance
      </p>

      <div className="mb-4 grid grid-cols-2 gap-2">
        {PRESET_LIST.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => store.applyTemplate(p.id)}
            className={
              store.preset === p.id
                ? "rounded-2xl bg-white p-2.5 text-left shadow-sm ring-2 ring-[#DEBB00]"
                : "rounded-2xl bg-white/70 p-2.5 text-left ring-1 ring-[#083060]/06 hover:ring-[#083060]/20"
            }
          >
            <div className="mb-1.5 flex h-6 overflow-hidden rounded-md">
              <div className="flex-1" style={{ background: p.swatch[0] }} />
              <div className="flex-1" style={{ background: p.swatch[1] }} />
            </div>
            <p className="text-[11px] font-medium text-[#083060]">{p.label}</p>
          </button>
        ))}
      </div>

      <Accordion type="multiple" defaultValue={["colors", "style", "logo"]} className="space-y-1">
        <Section id="colors" title="Colors">
          <div className="mb-3 flex gap-2">
            {(
              [
                ["solid", "Solid"],
                ["linear", "Gradient"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => store.setFgMode(id)}
                className={
                  store.fgMode === id
                    ? "rounded-full bg-[#083060] px-3 py-1.5 text-[11px] font-semibold text-white"
                    : "rounded-full bg-white px-3 py-1.5 text-[11px] text-[#083060]/55 ring-1 ring-[#083060]/08"
                }
              >
                {label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Foreground">
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={store.fgColor}
                  onChange={(e) => store.setFgColor(e.target.value)}
                  className="h-9 w-10 cursor-pointer rounded-lg border bg-transparent p-0.5"
                />
                <Input
                  value={store.fgColor}
                  onChange={(e) => store.setFgColor(e.target.value)}
                  className="h-9 font-mono text-xs"
                />
              </div>
            </Field>
            {store.fgMode === "linear" && (
              <Field label="Gradient end">
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={store.fgColor2}
                    onChange={(e) => store.setFgColor2(e.target.value)}
                    className="h-9 w-10 cursor-pointer rounded-lg border bg-transparent p-0.5"
                  />
                  <Input
                    value={store.fgColor2}
                    onChange={(e) => store.setFgColor2(e.target.value)}
                    className="h-9 font-mono text-xs"
                  />
                </div>
              </Field>
            )}
            <Field label="Background">
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={store.bgColor}
                  disabled={store.bgTransparent}
                  onChange={(e) => {
                    store.setBgTransparent(false);
                    store.setBgColor(e.target.value);
                  }}
                  className="h-9 w-10 cursor-pointer rounded-lg border bg-transparent p-0.5 disabled:opacity-40"
                />
                <Input
                  value={store.bgColor}
                  disabled={store.bgTransparent}
                  onChange={(e) => store.setBgColor(e.target.value)}
                  className="h-9 font-mono text-xs"
                />
              </div>
            </Field>
          </div>
          <div className="mt-3 flex items-center justify-between rounded-2xl bg-white px-3.5 py-2.5 ring-1 ring-[#083060]/06">
            <Label className="text-xs text-[#083060]/70">Transparent background</Label>
            <Switch checked={store.bgTransparent} onCheckedChange={store.setBgTransparent} />
          </div>
        </Section>

        <Section id="style" title="Style">
          {/* Large selected-style summary */}
          <div className="mb-4 flex items-center gap-3 rounded-2xl bg-white p-3 ring-1 ring-[#083060]/08">
            <div className="flex items-center gap-1.5">
              <StyleThumb id={store.bodyStyle} kind="body" active size="lg" />
              <StyleThumb id={store.eyeFrame} kind="eyeFrame" active size="lg" />
              <StyleThumb id={store.eyeBall} kind="eyeBall" active size="lg" />
            </div>
            <div className="min-w-0 space-y-1 text-[11px]">
              <p className="font-semibold text-[#083060]">Selected style</p>
              <p className="text-[#083060]/55">
                Body · {BODY_STYLES.find((s) => s.id === store.bodyStyle)?.label}
              </p>
              <p className="text-[#083060]/55">
                Eye · {EYE_FRAMES.find((s) => s.id === store.eyeFrame)?.label}
              </p>
              <p className="text-[#083060]/55">
                Ball · {EYE_BALLS.find((s) => s.id === store.eyeBall)?.label}
              </p>
            </div>
          </div>

          <p className="mb-2 text-[11px] font-medium text-[#083060]/45">Body</p>
          <StyleGrid
            options={BODY_STYLES}
            value={store.bodyStyle}
            onChange={store.setBodyStyle}
            columns={4}
            kind="body"
          />
          <p className="mb-2 mt-4 text-[11px] font-medium text-[#083060]/45">Eye frame</p>
          <StyleGrid
            options={EYE_FRAMES}
            value={store.eyeFrame}
            onChange={store.setEyeFrame}
            columns={4}
            kind="eyeFrame"
          />
          <p className="mb-2 mt-4 text-[11px] font-medium text-[#083060]/45">Eye ball</p>
          <StyleGrid
            options={EYE_BALLS}
            value={store.eyeBall}
            onChange={store.setEyeBall}
            columns={4}
            kind="eyeBall"
          />
        </Section>

        <Section id="logo" title="Logo">
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => onLogoFile(e.target.files?.[0] ?? null)}
          />
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              onLogoFile(e.dataTransfer.files?.[0] ?? null);
            }}
            className="mb-3 flex flex-col items-center justify-center gap-2 rounded-2xl bg-white px-4 py-6 text-center ring-1 ring-dashed ring-[#083060]/20"
          >
            {store.logoDataUrl ? (
              <img src={store.logoDataUrl} alt="Logo" className="h-16 w-16 rounded-xl object-contain" />
            ) : (
              <ImagePlus className="h-8 w-8 text-[#083060]/40" />
            )}
            <p className="text-xs text-[#083060]/50">Drag & drop or upload</p>
            <div className="flex flex-wrap justify-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="rounded-xl"
                onClick={() => fileRef.current?.click()}
              >
                <Upload className="mr-1 h-3.5 w-3.5" /> Upload
              </Button>
              {profile?.avatar_url && (
                <Button type="button" size="sm" variant="outline" className="rounded-xl" onClick={useProfileLogo}>
                  Use profile logo
                </Button>
              )}
              {store.logoDataUrl && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="rounded-xl text-destructive"
                  onClick={() => store.setLogo(null)}
                >
                  <Trash2 className="mr-1 h-3.5 w-3.5" /> Remove
                </Button>
              )}
            </div>
          </div>
          {store.logoDataUrl && (
            <div className="space-y-4">
              <Field label={`Logo size · ${Math.round(store.logoSize * 100)}%`}>
                <Slider
                  value={[store.logoSize]}
                  min={0.1}
                  max={0.35}
                  step={0.01}
                  onValueChange={([v]) => store.setLogoSize(v)}
                />
                <div className="mt-1 flex justify-between text-[9px] text-[#083060]/35">
                  <span>10%</span>
                  <span>22%</span>
                  <span>35%</span>
                </div>
              </Field>

              <div>
                <Label className="mb-1.5 block text-xs text-[#083060]/55">Padding</Label>
                <div className="flex flex-wrap gap-1.5">
                  {LOGO_PADDING_PRESETS.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => store.setLogoMargin(p)}
                      className={
                        store.logoMargin === p
                          ? "rounded-full bg-[#083060] px-2.5 py-1 text-[10px] font-semibold text-white"
                          : "rounded-full bg-white px-2.5 py-1 text-[10px] font-medium text-[#083060]/55 ring-1 ring-[#083060]/10"
                      }
                    >
                      {p}px
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <Label className="mb-1.5 block text-xs text-[#083060]/55">Logo shape</Label>
                <div className="flex flex-wrap gap-1.5">
                  {LOGO_SHAPES.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => store.setLogoShape(s.id)}
                      className={
                        store.logoShape === s.id
                          ? "rounded-full bg-[#083060] px-2.5 py-1 text-[10px] font-semibold text-white"
                          : "rounded-full bg-white px-2.5 py-1 text-[10px] font-medium text-[#083060]/55 ring-1 ring-[#083060]/10"
                      }
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              <p className="text-[11px] text-[#083060]/45">
                Modules under the logo are cleared automatically. Error correction set to H for reliable scans.
              </p>
            </div>
          )}
        </Section>
      </Accordion>
    </div>
  );
}

function Section({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <AccordionItem value={id} className="border-0 border-b border-[#083060]/08 last:border-b-0">
      <AccordionTrigger className="py-3.5 text-[13px] font-semibold text-[#083060] hover:no-underline">
        {title}
      </AccordionTrigger>
      <AccordionContent className="pb-6 pt-0">{children}</AccordionContent>
    </AccordionItem>
  );
}

function ContentFields({ profile }: { profile?: User }) {
  const { contentType, fields, patchFields } = useQrStudioStore();
  const f = fields;
  const vcfUrl =
    f.vcardUrl.trim() ||
    (profile?.username ? publicContactVcardUrl(profile.username) : "");

  switch (contentType) {
    case "url":
      return (
        <Field label="Destination URL">
          <Input
            value={f.url}
            onChange={(e) => patchFields({ url: e.target.value })}
            placeholder="https://"
          />
        </Field>
      );
    case "phone":
      return (
        <Field label="Phone number">
          <Input
            value={f.phone}
            onChange={(e) => patchFields({ phone: e.target.value })}
            placeholder="+1 555 000 0000"
          />
        </Field>
      );
    case "email":
      return (
        <div className="space-y-3">
          <Field label="Email">
            <Input value={f.email} onChange={(e) => patchFields({ email: e.target.value })} />
          </Field>
          <Field label="Subject (optional)">
            <Input
              value={f.emailSubject}
              onChange={(e) => patchFields({ emailSubject: e.target.value })}
            />
          </Field>
          <Field label="Body (optional)">
            <Textarea
              value={f.emailBody}
              onChange={(e) => patchFields({ emailBody: e.target.value })}
              rows={2}
            />
          </Field>
        </div>
      );
    case "whatsapp":
      return (
        <div className="space-y-3">
          <Field label="WhatsApp number">
            <Input
              value={f.whatsappPhone}
              onChange={(e) => patchFields({ whatsappPhone: e.target.value })}
              placeholder="15550000000"
            />
          </Field>
          <Field label="Message (optional)">
            <Textarea
              value={f.whatsappMessage}
              onChange={(e) => patchFields({ whatsappMessage: e.target.value })}
              rows={2}
            />
          </Field>
        </div>
      );
    case "vcard":
      return (
        <div className="space-y-3">
          <Field label="Contact download link (.vcf)">
            <Input
              value={vcfUrl}
              onChange={(e) => patchFields({ vcardUrl: e.target.value })}
              placeholder="https://…/contact.vcf"
              readOnly={Boolean(profile?.username)}
              className={profile?.username ? "bg-muted/40" : undefined}
            />
          </Field>
          <p className="text-[11px] leading-relaxed text-[#083060]/50">
            Scanning this QR downloads your LYNQ contact card as a .vcf file. Edit details anytime in
            Contact Card — the link stays the same.
          </p>
          {vcfUrl ? (
            <a
              href={vcfUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex text-[11px] font-semibold text-[#083060] underline-offset-2 hover:underline"
            >
              Test download
            </a>
          ) : null}
        </div>
      );
    default:
      return null;
  }
}
