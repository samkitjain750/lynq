import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SocialIcon } from "@/components/SocialIcon";
import {
  newContactId,
  CONTACT_LINK_PRESETS,
  SOCIAL_PLATFORM_OPTIONS,
  type ContactAddress,
  type ContactCardExtras,
  type ContactLink,
  type ContactPayment,
  type ContactSocial,
  type LabeledValue,
} from "@/lib/contact-card";
import {
  getPaymentMethod,
  getSocialUrlConfig,
  linkInputFromUrl,
  PAYMENT_METHODS,
  socialInputFromUrl,
  socialPlaceholder,
} from "@/lib/contact-urls";
import { PrefixedInput } from "@/components/ui/PrefixedInput";
import { PhoneNumberInput } from "@/components/ui/PhoneNumberInput";
import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";

type PatchExtras = (patch: Partial<ContactCardExtras> | ((prev: ContactCardExtras) => ContactCardExtras)) => void;

export function ContactPhonesEditor({ extras, onChange }: { extras: ContactCardExtras; onChange: PatchExtras }) {
  function update(id: string, patch: Partial<LabeledValue>) {
    onChange({
      phones: extras.phones.map((i) => (i.id === id ? { ...i, ...patch } : i)),
    });
  }
  function remove(id: string) {
    onChange({ phones: extras.phones.filter((i) => i.id !== id) });
  }
  function add() {
    onChange({
      phones: [...extras.phones, { id: newContactId(), label: "Mobile", value: "" }],
    });
  }

  return (
    <div className="space-y-3">
      {extras.phones.length === 0 ? (
        <EmptyBlockHint message="No phone numbers yet." />
      ) : (
        extras.phones.map((item) => (
          <div key={item.id} className="flex flex-wrap items-end gap-2 rounded-xl border bg-muted/20 p-3">
            <div className="min-w-[120px] flex-1 space-y-1">
              <Label className="text-xs text-muted-foreground">Label</Label>
              <Input
                value={item.label}
                onChange={(e) => update(item.id, { label: e.target.value })}
                placeholder="e.g. Mobile, Office"
              />
            </div>
            <div className="min-w-[200px] flex-[2] space-y-1">
              <Label className="text-xs text-muted-foreground">Number (+91 default)</Label>
              <PhoneNumberInput
                value={item.value.replace(/\D/g, "")}
                onChange={(fullDigits) => update(item.id, { value: fullDigits ? `+${fullDigits}` : "" })}
                variant="tel"
                placeholder="9876543210"
              />
            </div>
            <Button type="button" variant="ghost" size="icon" className="shrink-0 text-muted-foreground hover:text-destructive" onClick={() => remove(item.id)} aria-label="Remove">
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ))
      )}
      <Button type="button" variant="outline" size="sm" onClick={add}>
        <Plus className="mr-1.5 h-4 w-4" />
        Add phone
      </Button>
    </div>
  );
}

export function ContactEmailsEditor({ extras, onChange }: { extras: ContactCardExtras; onChange: PatchExtras }) {
  return (
    <LabeledValueEditor
      title="Email addresses"
      items={extras.emails}
      valuePlaceholder="you@example.com"
      defaultLabel="Email"
      valueLabel="Email"
      addLabel="email address"
      valueType="email"
      onChange={(emails) => onChange({ emails })}
    />
  );
}

function LabeledValueEditor({
  title,
  items,
  valuePlaceholder,
  defaultLabel,
  valueLabel = "Value",
  addLabel,
  valueType = "text",
  onChange,
}: {
  title: string;
  items: LabeledValue[];
  valuePlaceholder: string;
  defaultLabel: string;
  valueLabel?: string;
  addLabel?: string;
  valueType?: string;
  onChange: (items: LabeledValue[]) => void;
}) {
  function update(id: string, patch: Partial<LabeledValue>) {
    onChange(items.map((i) => (i.id === id ? { ...i, ...patch } : i)));
  }
  function remove(id: string) {
    onChange(items.filter((i) => i.id !== id));
  }
  function add() {
    onChange([...items, { id: newContactId(), label: defaultLabel, value: "" }]);
  }

  return (
    <div className="space-y-3">
      {items.length === 0 ? (
        <EmptyBlockHint message={`No ${title.toLowerCase()} yet.`} />
      ) : (
        items.map((item) => (
          <div key={item.id} className="flex flex-wrap items-end gap-2 rounded-xl border bg-muted/20 p-3">
            <div className="min-w-[120px] flex-1 space-y-1">
              <Label className="text-xs text-muted-foreground">Label</Label>
              <Input
                value={item.label}
                onChange={(e) => update(item.id, { label: e.target.value })}
                placeholder="e.g. Work, Personal"
              />
            </div>
            <div className="min-w-[180px] flex-[2] space-y-1">
              <Label className="text-xs text-muted-foreground">{valueLabel}</Label>
              <Input
                type={valueType}
                value={item.value}
                onChange={(e) => update(item.id, { value: e.target.value })}
                placeholder={valuePlaceholder}
              />
            </div>
            <Button type="button" variant="ghost" size="icon" className="shrink-0 text-muted-foreground hover:text-destructive" onClick={() => remove(item.id)} aria-label="Remove">
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ))
      )}
      <Button type="button" variant="outline" size="sm" onClick={add}>
        <Plus className="mr-1.5 h-4 w-4" />
        Add {addLabel ?? defaultLabel.toLowerCase()}
      </Button>
    </div>
  );
}

function EmptyBlockHint({ message }: { message: string }) {
  return <p className="rounded-lg border border-dashed bg-muted/30 px-3 py-4 text-sm text-muted-foreground">{message}</p>;
}

export function ContactAddressesEditor({ extras, onChange }: { extras: ContactCardExtras; onChange: PatchExtras }) {
  function update(id: string, patch: Partial<ContactAddress>) {
    onChange({
      addresses: extras.addresses.map((a) => (a.id === id ? { ...a, ...patch } : a)),
    });
  }
  function remove(id: string) {
    onChange({ addresses: extras.addresses.filter((a) => a.id !== id) });
  }
  function add() {
    onChange({
      addresses: [
        ...extras.addresses,
        { id: newContactId(), label: "Office", line1: "", line2: "", city: "", state: "", postal: "", country: "" },
      ],
    });
  }

  return (
    <div className="space-y-3">
      {extras.addresses.length === 0 ? (
        <EmptyBlockHint message="No addresses yet." />
      ) : (
        extras.addresses.map((addr) => (
        <div key={addr.id} className="space-y-3 rounded-xl border bg-muted/20 p-4">
          <div className="flex items-end gap-2">
            <div className="flex-1 space-y-1">
              <Label className="text-xs text-muted-foreground">Address name</Label>
              <Input value={addr.label} onChange={(e) => update(addr.id, { label: e.target.value })} placeholder="Office, Home, Warehouse…" />
            </div>
            <Button type="button" variant="ghost" size="icon" className="shrink-0 text-muted-foreground hover:text-destructive" onClick={() => remove(addr.id)} aria-label="Remove address">
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
          <Input value={addr.line1} onChange={(e) => update(addr.id, { line1: e.target.value })} placeholder="Street address" />
          <Input value={addr.line2 ?? ""} onChange={(e) => update(addr.id, { line2: e.target.value })} placeholder="Suite, floor, building" />
          <div className="grid gap-2 sm:grid-cols-2">
            <Input value={addr.city ?? ""} onChange={(e) => update(addr.id, { city: e.target.value })} placeholder="City" />
            <Input value={addr.state ?? ""} onChange={(e) => update(addr.id, { state: e.target.value })} placeholder="State / region" />
            <Input value={addr.postal ?? ""} onChange={(e) => update(addr.id, { postal: e.target.value })} placeholder="Postal code" />
            <Input value={addr.country ?? ""} onChange={(e) => update(addr.id, { country: e.target.value })} placeholder="Country" />
          </div>
        </div>
        ))
      )}
      <Button type="button" variant="outline" size="sm" onClick={add}>
        <Plus className="mr-1.5 h-4 w-4" />
        Add address
      </Button>
    </div>
  );
}

export function ContactLinksEditor({ extras, onChange }: { extras: ContactCardExtras; onChange: PatchExtras }) {
  const [showPresets, setShowPresets] = useState(false);
  function update(id: string, patch: Partial<ContactLink>) {
    onChange({ links: extras.links.map((l) => (l.id === id ? { ...l, ...patch } : l)) });
  }
  function remove(id: string) {
    onChange({ links: extras.links.filter((l) => l.id !== id) });
  }
  function add() {
    onChange({ links: [...extras.links, { id: newContactId(), label: "My link", url: "" }] });
  }
  function addPreset(preset: (typeof CONTACT_LINK_PRESETS)[number]) {
    if (extras.links.some((l) => l.label === preset.label)) return;
    onChange({
      links: [...extras.links, { id: newContactId(), label: preset.label, url: preset.url }],
    });
  }

  return (
    <div className="space-y-3">
      {extras.links.length === 0 ? (
        <EmptyBlockHint message="No custom links yet." />
      ) : (
        extras.links.map((link) => (
          <div key={link.id} className="flex flex-wrap items-end gap-2 rounded-xl border bg-muted/20 p-3">
            <div className="min-w-[120px] flex-1 space-y-1">
              <Label className="text-xs text-muted-foreground">Link name</Label>
              <Input value={link.label} onChange={(e) => update(link.id, { label: e.target.value })} placeholder="Portfolio, Shop…" />
            </div>
            <div className="min-w-0 flex-[2] basis-full space-y-1 sm:min-w-[180px] sm:basis-auto">
              <Label className="text-xs text-muted-foreground">URL</Label>
              <PrefixedInput
                prefix="https://"
                value={linkInputFromUrl(link.url)}
                onChange={(url) => update(link.id, { url: linkInputFromUrl(url) })}
                placeholder="yoursite.com/page"
              />
            </div>
            <Button type="button" variant="ghost" size="icon" className="shrink-0 text-muted-foreground hover:text-destructive" onClick={() => remove(link.id)} aria-label="Remove link">
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ))
      )}
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" size="sm" onClick={add}>
          <Plus className="mr-1.5 h-4 w-4" />
          Add custom link
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={() => setShowPresets((v) => !v)}>
          {showPresets ? "Hide presets" : "Add from presets"}
        </Button>
      </div>
      {showPresets ? (
        <div className="flex flex-wrap gap-2 rounded-lg border bg-muted/20 p-3">
          {CONTACT_LINK_PRESETS.map((preset) => (
            <Button
              key={preset.label}
              type="button"
              variant="secondary"
              size="sm"
              className="h-8 text-xs"
              disabled={extras.links.some((l) => l.label === preset.label)}
              onClick={() => addPreset(preset)}
            >
              + {preset.label}
            </Button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function ContactSocialsEditor({ extras, onChange }: { extras: ContactCardExtras; onChange: PatchExtras }) {
  function update(id: string, patch: Partial<ContactSocial>) {
    onChange({
      socials: extras.socials.map((s) => {
        if (s.id !== id) return s;
        const next = { ...s, ...patch };
        if (patch.platform) {
          const name = SOCIAL_PLATFORM_OPTIONS.find((p) => p.id === patch.platform)?.name;
          if (name && (s.label === getPlatformLabel(s.platform) || !s.label)) {
            next.label = name;
          }
        }
        return next;
      }),
    });
  }
  function remove(id: string) {
    onChange({ socials: extras.socials.filter((s) => s.id !== id) });
  }
  function add() {
    onChange({
      socials: [...extras.socials, { id: newContactId(), label: "Instagram", platform: "instagram", url: "" }],
    });
  }

  return (
    <div className="space-y-3">
      {extras.socials.length === 0 ? (
        <EmptyBlockHint message="No social profiles yet." />
      ) : (
        extras.socials.map((social) => (
        <div key={social.id} className="flex flex-wrap items-end gap-2 rounded-xl border bg-muted/20 p-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-background">
            <SocialIcon platform={social.platform} className="h-5 w-5" />
          </div>
          <div className="min-w-[100px] flex-1 space-y-1">
            <Label className="text-xs text-muted-foreground">Platform</Label>
            <select
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              value={social.platform}
              onChange={(e) => update(social.id, { platform: e.target.value })}
            >
              {SOCIAL_PLATFORM_OPTIONS.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
              <option value="other">Other</option>
            </select>
          </div>
          <div className="min-w-[100px] flex-1 space-y-1">
            <Label className="text-xs text-muted-foreground">Display name</Label>
            <Input value={social.label} onChange={(e) => update(social.id, { label: e.target.value })} placeholder="Custom label" />
          </div>
          <div className="min-w-0 flex-[2] basis-full space-y-1 sm:min-w-[180px] sm:basis-auto">
            <Label className="text-xs text-muted-foreground">Profile URL</Label>
            {getSocialUrlConfig(social.platform) ? (
              <PrefixedInput
                prefix={getSocialUrlConfig(social.platform)!.prefix}
                value={socialInputFromUrl(social.platform, social.url)}
                onChange={(url) => update(social.id, { url: socialInputFromUrl(social.platform, url) })}
                placeholder={socialPlaceholder(social.platform)}
              />
            ) : (
              <Input
                type="url"
                value={social.url}
                onChange={(e) => update(social.id, { url: e.target.value })}
                placeholder="https://…"
              />
            )}
          </div>
          <Button type="button" variant="ghost" size="icon" className="shrink-0 text-muted-foreground hover:text-destructive" onClick={() => remove(social.id)} aria-label="Remove social">
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
        ))
      )}
      <Button type="button" variant="outline" size="sm" onClick={add}>
        <Plus className="mr-1.5 h-4 w-4" />
        Add social profile
      </Button>
    </div>
  );
}

function getPlatformLabel(platform: string) {
  return SOCIAL_PLATFORM_OPTIONS.find((p) => p.id === platform)?.name ?? platform;
}

export function ContactProductsEditor({ extras, onChange }: { extras: ContactCardExtras; onChange: PatchExtras }) {
  return (
    <NamedListEditor
      title="product"
      items={extras.products}
      placeholder="e.g. Silver Rings, Custom Pendants…"
      onChange={(products) => onChange({ products })}
    />
  );
}

export function ContactPaymentsEditor({ extras, onChange }: { extras: ContactCardExtras; onChange: PatchExtras }) {
  function update(id: string, patch: Partial<ContactPayment>) {
    onChange({
      payments: extras.payments.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    });
  }
  function remove(id: string) {
    onChange({ payments: extras.payments.filter((p) => p.id !== id) });
  }
  function add() {
    onChange({
      payments: [...extras.payments, { id: newContactId(), type: "upi", label: "UPI", value: "" }],
    });
  }

  return (
    <div className="space-y-3">
      {extras.payments.length === 0 ? (
        <EmptyBlockHint message="No payment methods yet." />
      ) : (
        extras.payments.map((payment) => {
        const method = getPaymentMethod(payment.type);
        return (
          <div key={payment.id} className="space-y-2 rounded-xl border bg-muted/20 p-3">
            <div className="flex flex-wrap items-end gap-2">
              <div className="min-w-[120px] flex-1 space-y-1">
                <Label className="text-xs text-muted-foreground">Method</Label>
                <select
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                  value={payment.type}
                  onChange={(e) => {
                    const type = e.target.value;
                    const name = getPaymentMethod(type)?.name ?? "Payment";
                    update(payment.id, { type, label: name });
                  }}
                >
                  {PAYMENT_METHODS.map((m) => (
                    <option key={m.id} value={m.id}>{m.name}</option>
                  ))}
                </select>
              </div>
              <div className="min-w-[120px] flex-1 space-y-1">
                <Label className="text-xs text-muted-foreground">Label</Label>
                <Input value={payment.label} onChange={(e) => update(payment.id, { label: e.target.value })} placeholder="Pay via UPI" />
              </div>
              <Button type="button" variant="ghost" size="icon" className="shrink-0 text-muted-foreground hover:text-destructive" onClick={() => remove(payment.id)} aria-label="Remove payment">
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">{method?.name ?? "Payment"} details</Label>
              {method && method.prefix && !method.prefix.startsWith("upi://") ? (
                <PrefixedInput
                  prefix={method.prefix}
                  value={payment.value}
                  onChange={(value) => update(payment.id, { value })}
                  placeholder={method.placeholder}
                />
              ) : (
                <Input
                  value={payment.value}
                  onChange={(e) => update(payment.id, { value: e.target.value })}
                  placeholder={method?.placeholder ?? "UPI ID"}
                />
              )}
              {method?.hint && <p className="text-xs text-muted-foreground">{method.hint}</p>}
            </div>
          </div>
        );
        })
      )}
      <Button type="button" variant="outline" size="sm" onClick={add}>
        <Plus className="mr-1.5 h-4 w-4" />
        Add payment method
      </Button>
    </div>
  );
}

function NamedListEditor({
  title,
  items,
  placeholder,
  onChange,
}: {
  title: string;
  items: { id: string; name: string }[];
  placeholder: string;
  onChange: (items: { id: string; name: string }[]) => void;
}) {
  function update(id: string, name: string) {
    onChange(items.map((s) => (s.id === id ? { ...s, name } : s)));
  }
  function remove(id: string) {
    onChange(items.filter((s) => s.id !== id));
  }
  function add() {
    onChange([...items, { id: newContactId(), name: "" }]);
  }

  return (
    <div className="space-y-3">
      {items.length === 0 ? (
        <EmptyBlockHint message={`No ${title}s yet.`} />
      ) : (
        items.map((item) => (
          <div key={item.id} className="flex items-end gap-2 rounded-xl border bg-muted/20 p-3">
            <div className="min-w-0 flex-1 space-y-1">
              <Label className="text-xs capitalize text-muted-foreground">{title}</Label>
              <Input value={item.name} onChange={(e) => update(item.id, e.target.value)} placeholder={placeholder} />
            </div>
            <Button type="button" variant="ghost" size="icon" className="shrink-0 text-muted-foreground hover:text-destructive" onClick={() => remove(item.id)} aria-label={`Remove ${title}`}>
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ))
      )}
      <Button type="button" variant="outline" size="sm" onClick={add}>
        <Plus className="mr-1.5 h-4 w-4" />
        Add {title}
      </Button>
    </div>
  );
}

export function ContactServicesEditor({ extras, onChange }: { extras: ContactCardExtras; onChange: PatchExtras }) {
  return (
    <NamedListEditor
      title="service"
      items={extras.services}
      placeholder="e.g. 92.5 Silver Jewellery, Repairs…"
      onChange={(services) => onChange({ services })}
    />
  );
}
