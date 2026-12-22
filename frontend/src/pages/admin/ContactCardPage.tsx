import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, publicContactVcardUrl, type Link as LinkType, type SocialLink, type Theme, type User } from "@/lib/api";
import {
  buildContactCardForm,
  buildContactCardFormFromLinks,
  contactFormToPayload,
  EMPTY_CONTACT_FORM,
  formatAddressBlock,
  formatServicesProductsList,
  type ContactCardExtras,
  type ContactCardForm,
} from "@/lib/contact-card";
import { contactCardSectionBadge, type ContactCardSectionId } from "@/lib/contact-card-sections";
import { buildPaymentUrl, type PaymentMethodId } from "@/lib/contact-urls";
import { BRAND } from "@/lib/branding";
import {
  ContactAddressesEditor,
  ContactEmailsEditor,
  ContactLinksEditor,
  ContactPaymentsEditor,
  ContactPhonesEditor,
  ContactProductsEditor,
  ContactServicesEditor,
  ContactSocialsEditor,
} from "@/components/admin/ContactCardEditors";
import { ContactCardVisualPreview } from "@/components/admin/ContactCardVisualPreview";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useAdminQueryScope } from "@/hooks/useAdminQueryScope";
import { Download, RefreshCw } from "lucide-react";

const DEFAULT_OPEN_SECTIONS: ContactCardSectionId[] = ["identity"];

export default function ContactCardPage() {
  const qc = useQueryClient();
  const scope = useAdminQueryScope();
  const [form, setForm] = useState<ContactCardForm>(EMPTY_CONTACT_FORM);
  const [showButton, setShowButton] = useState(true);
  const [saving, setSaving] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [openSections, setOpenSections] = useState<ContactCardSectionId[]>(DEFAULT_OPEN_SECTIONS);

  const { data: profile } = useQuery({
    queryKey: ["my-profile", scope],
    queryFn: async () => (await api.get<User>("/users/profile")).data,
  });

  const { data: socials = [] } = useQuery({
    queryKey: ["socials-preview", scope],
    queryFn: async () => (await api.get<SocialLink[]>("/socials")).data.filter((s) => s.active),
  });

  const { data: links = [] } = useQuery({
    queryKey: ["links", scope],
    queryFn: async () => (await api.get<LinkType[]>("/links")).data,
  });

  const { data: theme } = useQuery({
    queryKey: ["my-theme", scope],
    queryFn: async () => (await api.get<Theme>("/themes")).data,
  });

  useEffect(() => {
    setHydrated(false);
  }, [scope]);

  useEffect(() => {
    if (!profile || hydrated) return;
    setForm(buildContactCardForm(profile));
    setHydrated(true);
  }, [profile, hydrated]);

  useEffect(() => {
    if (theme) setShowButton(theme.show_contact_card !== false);
  }, [theme]);

  const profileUrl = profile ? `${window.location.origin}/${profile.username}` : "";

  function patchExtras(patch: Partial<ContactCardExtras> | ((prev: ContactCardExtras) => ContactCardExtras)) {
    setForm((f) => ({
      ...f,
      extras: typeof patch === "function" ? patch(f.extras) : { ...f.extras, ...patch },
    }));
  }

  const previewFields = useMemo(() => {
    const lines: { label: string; value: string }[] = [];
    if (form.display_name) lines.push({ label: "Card name", value: form.display_name });
    if (form.contact_tagline) lines.push({ label: "Tagline", value: form.contact_tagline });
    if (form.category) lines.push({ label: "Job title", value: form.category });
    if (form.contact_company) lines.push({ label: "Company", value: form.contact_company });
    if (form.contact_department) lines.push({ label: "Department", value: form.contact_department });
    if (form.contact_industry) lines.push({ label: "Industry", value: form.contact_industry });
    const offerings = formatServicesProductsList(form.extras.services, form.extras.products);
    if (offerings) lines.push({ label: "Services & products", value: offerings });
    form.extras.payments.filter((p) => p.value.trim()).forEach((p) => {
      lines.push({
        label: p.label || "Payment",
        value: `${p.value} → ${buildPaymentUrl(p.type as PaymentMethodId, p.value)}`,
      });
    });
    if (form.extras.working_hours.trim()) lines.push({ label: "Hours", value: form.extras.working_hours.trim() });
    if (form.extras.business_highlights.trim()) lines.push({ label: "Highlights", value: form.extras.business_highlights.trim() });
    if (form.extras.bank_details.trim()) lines.push({ label: "Bank details", value: form.extras.bank_details.trim() });
    form.extras.phones.filter((p) => p.value.trim()).forEach((p) => lines.push({ label: p.label, value: p.value }));
    form.extras.emails.filter((e) => e.value.trim()).forEach((e) => lines.push({ label: e.label, value: e.value }));
    form.extras.addresses.forEach((a) => {
      const text = formatAddressBlock(a);
      if (text) lines.push({ label: a.label, value: text });
    });
    form.extras.links.filter((l) => l.url.trim()).forEach((l) => lines.push({ label: l.label, value: l.url }));
    form.extras.socials.filter((s) => s.url.trim()).forEach((s) => lines.push({ label: s.label, value: s.url }));
    if (profileUrl) lines.push({ label: `${BRAND.name} page`, value: profileUrl });
    if (form.bio) lines.push({ label: "Note", value: form.bio });
    return lines;
  }, [form, profileUrl]);

  async function save() {
    if (!profile) return;
    setSaving(true);
    try {
      await api.put("/users/profile", contactFormToPayload(form, profile.username));
      await api.put("/themes", { show_contact_card: showButton });
      toast.success("Contact card saved");
      qc.invalidateQueries({ queryKey: ["my-profile"] });
      qc.invalidateQueries({ queryKey: ["my-theme"] });
    } catch (err) {
      const msg = (err as { response?: { data?: { error?: string } } }).response?.data?.error;
      toast.error(msg ?? "Save failed — check emails and URLs are valid");
    } finally {
      setSaving(false);
    }
  }

  function refillFromProfile() {
    if (!profile) return;
    setForm(buildContactCardFormFromLinks(profile, socials, links));
    toast.message("Filled from Links & social icons");
  }

  if (!profile) {
    return <div className="h-64 animate-pulse rounded-xl bg-muted" />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Contact card</h1>
          <p className="mt-1 max-w-xl text-muted-foreground">
            Build your digital business card for Save contact / vCard. This stays separate from your public Links.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" asChild>
            <Link to="/admin/links">Edit on Links page</Link>
          </Button>
          <Button variant="outline" size="sm" onClick={refillFromProfile}>
          <RefreshCw className="mr-1.5 h-4 w-4" />
          Auto-fill from Links
        </Button>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <div className="space-y-4">
          <Card className="p-0">
            <Accordion
              type="multiple"
              value={openSections}
              onValueChange={(value) => setOpenSections(value as ContactCardSectionId[])}
              className="px-5 sm:px-6"
            >
              <ContactSection
                id="identity"
                title="Identity"
                description="Name shown on your contact card"
                form={form}
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Card name" hint="Saved as the contact name when someone downloads">
                    <Input
                      value={form.display_name}
                      onChange={(e) => setForm({ ...form, display_name: e.target.value })}
                      placeholder="Your name or business name"
                    />
                  </Field>
                  <Field label="Username" hint="Nickname in the vCard file">
                    <Input value={`@${profile.username}`} disabled />
                  </Field>
                  <div className="sm:col-span-2">
                    <Field label="Tagline">
                      <Input
                        value={form.contact_tagline}
                        onChange={(e) => setForm({ ...form, contact_tagline: e.target.value })}
                        placeholder="Short headline under your name"
                      />
                    </Field>
                  </div>
                  <div className="sm:col-span-2">
                    <Field label="Date of birth" hint="Optional — included in downloaded contact card">
                      <Input
                        type="date"
                        value={form.date_of_birth}
                        onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })}
                      />
                    </Field>
                  </div>
                  <p className="text-sm text-muted-foreground sm:col-span-2">
                    Photo from{" "}
                    <Link to="/admin/profile" className="font-medium text-foreground underline">Profile</Link>
                    {" "}is included in downloads when uploaded.
                  </p>
                </div>
              </ContactSection>

              <ContactSection
                id="professional"
                title="Professional"
                description="Work and business details"
                form={form}
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Job title">
                    <Input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="Founder, Designer…" />
                  </Field>
                  <Field label="Company">
                    <Input value={form.contact_company} onChange={(e) => setForm({ ...form, contact_company: e.target.value })} placeholder="Business name" />
                  </Field>
                  <Field label="Department" className="sm:col-span-2">
                    <Input value={form.contact_department} onChange={(e) => setForm({ ...form, contact_department: e.target.value })} placeholder="Sales, Marketing…" />
                  </Field>
                  <Field label="Industry">
                    <Input value={form.contact_industry} onChange={(e) => setForm({ ...form, contact_industry: e.target.value })} placeholder="Jewellery, Retail, Technology…" />
                  </Field>
                </div>
              </ContactSection>

              <ContactSection
                id="offerings"
                title="Services & products"
                description="What you offer — shown on your card and contact download"
                form={form}
              >
                <div className="space-y-6">
                  <div>
                    <p className="mb-3 text-sm font-medium">Services offered</p>
                    <ContactServicesEditor extras={form.extras} onChange={patchExtras} />
                  </div>
                  <div>
                    <p className="mb-3 text-sm font-medium">Products offered</p>
                    <ContactProductsEditor extras={form.extras} onChange={patchExtras} />
                  </div>
                </div>
              </ContactSection>

              <ContactSection
                id="payments"
                title="Payment details"
                description="UPI, Paytm, or Google Pay — visitors tap to open the payment screen"
                form={form}
              >
                <ContactPaymentsEditor extras={form.extras} onChange={patchExtras} />
              </ContactSection>

              <ContactSection
                id="contact"
                title="Contact"
                description="Phone numbers and emails with custom labels"
                form={form}
              >
                <div className="space-y-6">
                  <ContactPhonesEditor extras={form.extras} onChange={patchExtras} />
                  <ContactEmailsEditor extras={form.extras} onChange={patchExtras} />
                </div>
              </ContactSection>

              <ContactSection
                id="locations"
                title="Locations"
                description="Multiple addresses with custom names"
                form={form}
              >
                <ContactAddressesEditor extras={form.extras} onChange={patchExtras} />
              </ContactSection>

              <ContactSection
                id="links"
                title="Links & social"
                description="Custom links and social profiles on your card"
                form={form}
              >
                <div className="space-y-6">
                  <div>
                    <p className="mb-3 text-sm font-medium">Custom links</p>
                    <ContactLinksEditor extras={form.extras} onChange={patchExtras} />
                  </div>
                  <div>
                    <p className="mb-3 text-sm font-medium">Social media</p>
                    <ContactSocialsEditor extras={form.extras} onChange={patchExtras} />
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Your {BRAND.name} page is always included: <span className="font-mono text-xs">{profileUrl.replace(/^https?:\/\//, "")}</span>
                  </p>
                </div>
              </ContactSection>

              <ContactSection
                id="about"
                title="About"
                description="Bio, highlights, hours, and bank details"
                form={form}
              >
                <div className="space-y-4">
                  <Field label="Bio / introduction">
                    <Textarea rows={4} maxLength={500} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} placeholder="Tell people about you or your business" />
                  </Field>
                  <Field label="Business highlights (optional)">
                    <Textarea
                      rows={3}
                      maxLength={1000}
                      value={form.extras.business_highlights}
                      onChange={(e) => patchExtras({ business_highlights: e.target.value })}
                      placeholder="Awards, certifications, years in business…"
                    />
                  </Field>
                  <Field label="Working hours (optional)">
                    <Input
                      value={form.extras.working_hours}
                      onChange={(e) => patchExtras({ working_hours: e.target.value })}
                      placeholder="Mon–Sat 10am–7pm"
                    />
                  </Field>
                  <Field label="Bank account details (optional)">
                    <Textarea
                      rows={3}
                      maxLength={1000}
                      value={form.extras.bank_details}
                      onChange={(e) => patchExtras({ bank_details: e.target.value })}
                      placeholder="Account name, bank, IFSC, account number…"
                    />
                  </Field>
                </div>
              </ContactSection>
            </Accordion>
          </Card>

          <Card className="flex items-center justify-between p-4">
            <div>
              <p className="font-medium">Show Save contact button</p>
              <p className="text-sm text-muted-foreground">Let visitors download your card from your public page</p>
            </div>
            <Switch checked={showButton} onCheckedChange={setShowButton} />
          </Card>

          <div className="flex justify-end pb-4">
            <Button onClick={save} disabled={saving} className="bg-brand text-brand-foreground hover:bg-brand/90">
              {saving ? "Saving…" : "Save contact card"}
            </Button>
          </div>
        </div>

        <div className="space-y-4 xl:sticky xl:top-8 xl:self-start">
          <div>
            <p className="mb-3 text-sm font-medium text-muted-foreground">Card preview</p>
            <ContactCardVisualPreview profile={profile} form={form} profileUrl={profileUrl} />
          </div>

          <Card className="p-4">
            <p className="mb-3 text-sm font-semibold">vCard fields</p>
            {previewFields.length === 0 ? (
              <p className="text-sm text-muted-foreground">Add details to preview the download.</p>
            ) : (
              <dl className="max-h-64 space-y-2 overflow-y-auto text-sm">
                {previewFields.map((line, i) => (
                  <div key={`${line.label}-${i}`}>
                    <dt className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{line.label}</dt>
                    <dd className="mt-0.5 break-words">{line.value}</dd>
                  </div>
                ))}
              </dl>
            )}
            <Button variant="outline" size="sm" className="mt-4 w-full" asChild>
              <a href={publicContactVcardUrl(profile.username)} download={`${profile.username}.vcf`}>
                <Download className="mr-2 h-4 w-4" />
                Test download
              </a>
            </Button>
          </Card>
        </div>
      </div>
    </div>
  );
}

function ContactSection({
  id,
  title,
  description,
  form,
  children,
}: {
  id: ContactCardSectionId;
  title: string;
  description: string;
  form: ContactCardForm;
  children: React.ReactNode;
}) {
  const badge = contactCardSectionBadge(form, id);

  return (
    <AccordionItem value={id} className="border-border">
      <AccordionTrigger className="py-5 hover:no-underline">
        <span className="flex min-w-0 flex-1 items-start justify-between gap-3 pr-2 text-left">
          <span className="min-w-0">
            <span className="block text-base font-semibold text-foreground">{title}</span>
            <span className="mt-0.5 block text-sm font-normal text-muted-foreground">{description}</span>
          </span>
          {badge ? (
            <span className="shrink-0 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
              {badge}
            </span>
          ) : (
            <span className="shrink-0 rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
              Empty
            </span>
          )}
        </span>
      </AccordionTrigger>
      <AccordionContent className="pb-6">{children}</AccordionContent>
    </AccordionItem>
  );
}

function Field({ label, hint, className, children }: { label: string; hint?: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={cn("min-w-0 space-y-1.5", className)}>
      <Label>{label}</Label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
