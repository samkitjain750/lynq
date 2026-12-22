import { z } from "zod";

export const labeledValueSchema = z.object({
  id: z.string().min(1),
  label: z.string().max(40),
  value: z.string().max(255),
});

export const contactAddressSchema = z.object({
  id: z.string().min(1),
  label: z.string().max(40),
  line1: z.string().max(120),
  line2: z.string().max(120).optional().or(z.literal("")),
  city: z.string().max(80).optional().or(z.literal("")),
  state: z.string().max(80).optional().or(z.literal("")),
  postal: z.string().max(20).optional().or(z.literal("")),
  country: z.string().max(80).optional().or(z.literal("")),
});

/** Accept https, http, mailto, and tel — matches frontend contact URL rules. */
export function isValidContactUrl(raw: string): boolean {
  const u = raw.trim();
  if (!u || u.length > 500) return false;
  try {
    if (/^tel:/i.test(u)) {
      return /^tel:\+?\d[\d\s\-().]{5,}$/i.test(u);
    }
    if (/^mailto:/i.test(u)) {
      const parsed = new URL(u);
      return parsed.protocol === "mailto:" && parsed.pathname.includes("@");
    }
    if (/^(whatsapp|upi|paytm|phonepe|gpay):/i.test(u)) {
      return u.length >= 8;
    }
    const parsed = new URL(/^https?:\/\//i.test(u) ? u : `https://${u}`);
    return Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

export const contactLinkSchema = z.object({
  id: z.string().min(1),
  label: z.string().max(80),
  url: z
    .string()
    .min(1)
    .max(500)
    .refine(isValidContactUrl, { message: "Invalid link URL" }),
});

export const contactSocialSchema = z.object({
  id: z.string().min(1),
  label: z.string().max(40),
  platform: z.string().max(30),
  url: z
    .string()
    .min(1)
    .max(500)
    .refine(isValidContactUrl, { message: "Invalid social URL" }),
});

export const contactServiceSchema = z.object({
  id: z.string().min(1),
  name: z.string().max(120),
});

export const contactPaymentSchema = z.object({
  id: z.string().min(1),
  type: z.enum(["upi", "gpay", "paytm", "phonepe"]),
  label: z.string().max(40),
  value: z.string().min(1).max(500),
});

export const contactCardDataSchema = z.object({
  phones: z.array(labeledValueSchema).max(20).default([]),
  emails: z.array(labeledValueSchema).max(20).default([]),
  addresses: z.array(contactAddressSchema).max(10).default([]),
  links: z.array(contactLinkSchema).max(20).default([]),
  socials: z.array(contactSocialSchema).max(20).default([]),
  services: z.array(contactServiceSchema).max(30).default([]),
  products: z.array(contactServiceSchema).max(30).default([]),
  payments: z.array(contactPaymentSchema).max(10).default([]),
  working_hours: z.string().max(500).default(""),
  business_highlights: z.string().max(1000).default(""),
  bank_details: z.string().max(1000).default(""),
});

export type LabeledValue = z.infer<typeof labeledValueSchema>;
export type ContactAddress = z.infer<typeof contactAddressSchema>;
export type ContactLink = z.infer<typeof contactLinkSchema>;
export type ContactSocial = z.infer<typeof contactSocialSchema>;
export type ContactService = z.infer<typeof contactServiceSchema>;
export type ContactPayment = z.infer<typeof contactPaymentSchema>;
export type ContactCardData = z.infer<typeof contactCardDataSchema>;

export const EMPTY_CONTACT_CARD_DATA: ContactCardData = {
  phones: [],
  emails: [],
  addresses: [],
  links: [],
  socials: [],
  services: [],
  products: [],
  payments: [],
  working_hours: "",
  business_highlights: "",
  bank_details: "",
};

export function parseContactCardData(raw: unknown): ContactCardData {
  if (!raw) return { ...EMPTY_CONTACT_CARD_DATA };
  try {
    const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
    const result = contactCardDataSchema.safeParse(parsed);
    if (result.success) return { ...EMPTY_CONTACT_CARD_DATA, ...result.data };
    return { ...EMPTY_CONTACT_CARD_DATA };
  } catch {
    return { ...EMPTY_CONTACT_CARD_DATA };
  }
}

export function telType(label: string): string {
  const l = label.toLowerCase();
  if (l.includes("work") || l.includes("office")) return "WORK";
  if (l.includes("home")) return "HOME";
  if (l.includes("fax")) return "FAX";
  return "CELL";
}

export function emailType(label: string): string {
  const l = label.toLowerCase();
  if (l.includes("work") || l.includes("office")) return "WORK";
  if (l.includes("home")) return "HOME";
  return "INTERNET";
}
