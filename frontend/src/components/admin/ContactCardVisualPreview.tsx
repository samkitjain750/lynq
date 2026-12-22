import { ProfileAvatar } from "@/components/ProfileAvatar";
import { SocialIcon } from "@/components/SocialIcon";
import { buildPaymentUrl, buildSocialUrl, type PaymentMethodId } from "@/lib/contact-urls";
import { formatAddressBlock, formatServicesProductsList, type ContactCardForm } from "@/lib/contact-card";
import { Briefcase, Building2, Clock, Factory, Globe, IndianRupee, Landmark, Link2, Mail, MapPin, Phone, Quote, Sparkles, Wrench } from "lucide-react";

type Props = {
  profile: { username: string; display_name?: string | null; avatar_url?: string | null; verified?: boolean };
  form: ContactCardForm;
  profileUrl: string;
};

type Row = { icon: typeof Phone; label: string; value: string };

export function ContactCardVisualPreview({ profile, form, profileUrl }: Props) {
  const name = form.display_name || profile.username;

  const professionalRows: Row[] = [
    form.contact_tagline.trim() && { icon: Quote, label: "Tagline", value: form.contact_tagline.trim() },
    form.category.trim() && { icon: Briefcase, label: "Job title", value: form.category.trim() },
    form.contact_company.trim() && { icon: Building2, label: "Company", value: form.contact_company.trim() },
    form.contact_department.trim() && { icon: Building2, label: "Department", value: form.contact_department.trim() },
    form.contact_industry.trim() && { icon: Factory, label: "Industry", value: form.contact_industry.trim() },
    form.extras.working_hours.trim() && { icon: Clock, label: "Hours", value: form.extras.working_hours.trim() },
    form.extras.business_highlights.trim() && { icon: Sparkles, label: "Highlights", value: form.extras.business_highlights.trim() },
    form.extras.bank_details.trim() && { icon: Landmark, label: "Bank details", value: form.extras.bank_details.trim() },
  ].filter((r): r is Row => Boolean(r));

  const offerings = formatServicesProductsList(form.extras.services, form.extras.products);
  const offeringRow: Row[] = offerings
    ? [{ icon: Wrench, label: "Services & products", value: offerings }]
    : [];

  const paymentRows = form.extras.payments
    .filter((p) => p.value.trim())
    .map((p) => ({
      icon: IndianRupee,
      label: p.label,
      value: buildPaymentUrl(p.type as PaymentMethodId, p.value),
    }));

  const phoneRows = form.extras.phones.filter((p) => p.value.trim()).map((p) => ({
    icon: Phone,
    label: p.label,
    value: p.value,
  }));
  const emailRows = form.extras.emails.filter((e) => e.value.trim()).map((e) => ({
    icon: Mail,
    label: e.label,
    value: e.value,
  }));
  const addressRows = form.extras.addresses
    .map((a) => ({ addr: a, text: formatAddressBlock(a) }))
    .filter((x): x is { addr: typeof form.extras.addresses[0]; text: string } => Boolean(x.text))
    .map(({ addr, text }) => ({
      icon: MapPin,
      label: addr.label,
      value: text,
    }));
  const linkRows = form.extras.links.filter((l) => l.url.trim()).map((l) => ({
    icon: Link2,
    label: l.label,
    value: l.url.replace(/^https?:\/\//, ""),
  }));

  const rows = [...professionalRows, ...offeringRow, ...paymentRows, ...phoneRows, ...emailRows, ...addressRows, ...linkRows];

  const socials = form.extras.socials
    .filter((s) => s.url.trim())
    .map((s) => ({ ...s, url: buildSocialUrl(s.platform, s.url) }))
    .filter((s) => s.url);

  return (
    <div className="overflow-hidden rounded-2xl border bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white shadow-xl">
      <div className="p-6 pb-4">
        <div className="flex items-start gap-4">
          <ProfileAvatar
            profile={{ ...profile, display_name: name }}
            className="h-16 w-16 shrink-0 rounded-full ring-2 ring-white/20"
          />
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-lg font-bold">{name}</h3>
            {(form.category || form.contact_company) && (
              <p className="mt-1 text-sm text-white/70">
                {[form.category, form.contact_company].filter(Boolean).join(" at ")}
              </p>
            )}
          </div>
        </div>
        {form.bio && (
          <p className="mt-4 line-clamp-3 text-sm leading-relaxed text-white/75">{form.bio}</p>
        )}
      </div>

      {rows.length > 0 && (
        <div className="space-y-2.5 border-t border-white/10 bg-black/20 px-6 py-4">
          {rows.map((row) => (
            <div key={`${row.label}-${row.value}`} className="flex items-start gap-2.5 text-sm">
              <row.icon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-white/50" />
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-wide text-white/45">{row.label}</p>
                <p className="truncate text-white/90">{row.value}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {socials.length > 0 && (
        <div className="border-t border-white/10 px-6 py-3">
          <p className="mb-2 text-[10px] font-semibold uppercase tracking-wide text-white/45">Social</p>
          <div className="flex flex-wrap gap-2">
            {socials.map((s) => (
              <a
                key={s.id}
                href={s.url}
                target="_blank"
                rel="noreferrer"
                title={s.label}
                className="flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1.5 text-xs transition hover:bg-white/20"
              >
                <SocialIcon platform={s.platform} className="h-3.5 w-3.5" colored={false} />
                <span className="max-w-[100px] truncate">{s.label}</span>
              </a>
            ))}
          </div>
        </div>
      )}

      <div className="flex items-center gap-2 border-t border-white/10 bg-black/30 px-6 py-3 text-[10px] text-white/45">
        <Globe className="h-3 w-3 shrink-0" />
        <span className="truncate">{profileUrl.replace(/^https?:\/\//, "")}</span>
      </div>
    </div>
  );
}
