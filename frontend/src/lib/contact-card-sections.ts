import { formatAddressBlock, type ContactCardForm } from "@/lib/contact-card";

export type ContactCardSectionId =
  | "identity"
  | "professional"
  | "offerings"
  | "payments"
  | "contact"
  | "locations"
  | "links"
  | "about";

export function contactCardSectionBadge(form: ContactCardForm, id: ContactCardSectionId): string | null {
  const { extras } = form;

  switch (id) {
    case "identity": {
      const count = [form.display_name, form.contact_tagline].filter((v) => v.trim()).length;
      return count > 0 ? `${count} filled` : null;
    }
    case "professional": {
      const count = [form.category, form.contact_company, form.contact_department, form.contact_industry].filter((v) =>
        v.trim(),
      ).length;
      return count > 0 ? `${count} filled` : null;
    }
    case "offerings": {
      const services = extras.services.filter((s) => s.name.trim()).length;
      const products = extras.products.filter((s) => s.name.trim()).length;
      const total = services + products;
      if (total === 0) return null;
      const parts: string[] = [];
      if (services) parts.push(`${services} service${services === 1 ? "" : "s"}`);
      if (products) parts.push(`${products} product${products === 1 ? "" : "s"}`);
      return parts.join(", ");
    }
    case "payments": {
      const count = extras.payments.filter((p) => p.value.trim()).length;
      return count > 0 ? `${count} method${count === 1 ? "" : "s"}` : null;
    }
    case "contact": {
      const phones = extras.phones.filter((p) => p.value.trim()).length;
      const emails = extras.emails.filter((e) => e.value.trim()).length;
      const total = phones + emails;
      if (total === 0) return null;
      const parts: string[] = [];
      if (phones) parts.push(`${phones} phone${phones === 1 ? "" : "s"}`);
      if (emails) parts.push(`${emails} email${emails === 1 ? "" : "s"}`);
      return parts.join(", ");
    }
    case "locations": {
      const count = extras.addresses.filter((a) => formatAddressBlock(a)).length;
      return count > 0 ? `${count} address${count === 1 ? "" : "es"}` : null;
    }
    case "links": {
      const links = extras.links.filter((l) => l.url.trim()).length;
      const socials = extras.socials.filter((s) => s.url.trim()).length;
      const total = links + socials;
      if (total === 0) return null;
      const parts: string[] = [];
      if (links) parts.push(`${links} link${links === 1 ? "" : "s"}`);
      if (socials) parts.push(`${socials} social${socials === 1 ? "" : "s"}`);
      return parts.join(", ");
    }
    case "about": {
      const count = [form.bio, extras.business_highlights, extras.working_hours, extras.bank_details].filter((v) =>
        v.trim(),
      ).length;
      return count > 0 ? `${count} filled` : null;
    }
    default:
      return null;
  }
}
