import type { ExtractedContactData, FieldConfidence, CardDesignAnalysis, AdditionalContact } from "./types.js";
import { extractDominantColors } from "./CardImageProcessingService.js";
import { normalizeExtractedData } from "./normalize-extracted.js";
import { coerceAdditionalContacts } from "./additional-contacts.js";
import { reconcileExtractedPhones } from "./phone-normalize.js";
import { dedupeLogoRegions, type LogoRegion } from "./logo-regions.js";

const OPENAI_URL = "https://api.openai.com/v1/chat/completions";

function publicImageUrl(relativePath: string): string {
  const base = process.env.API_PUBLIC_URL ?? process.env.FRONTEND_URL ?? "http://localhost:3011";
  return `${base.replace(/\/$/, "")}${relativePath.startsWith("/") ? relativePath : `/${relativePath}`}`;
}

const EXTRACTION_PROMPT = `You are an expert at reading visiting/business cards (India and international).
You may receive 1–2 images (front and/or back). Read ALL images and merge information into one record.

Return ONLY valid JSON with this shape:
{
  "person": { "first_name", "middle_name", "last_name", "full_name", "designation", "department" },
  "company": { "name", "description", "industry" },
  "contact": { "mobile", "office_phone", "whatsapp", "email", "secondary_email" },
  "online": { "website", "instagram", "facebook", "linkedin", "twitter", "youtube" },
  "location": { "address", "city", "state", "country", "postal_code" },
  "other": { "tagline", "services", "additional_text" },
  "additional_contacts": [
    { "full_name", "designation", "mobile", "office_phone", "whatsapp", "email" }
  ],
  "confidence": { "<field_name>": "high"|"medium"|"low" },
  "design": { "style": "corporate|minimal|luxury|modern|creative|professional|traditional|bold", "primary_color", "secondary_color", "accent_color" },
  "logo_regions": [{
    "x": 0-1, "y": 0-1, "width": 0-1, "height": 0-1,
    "label": "description",
    "image": "front"|"back",
    "confidence": "high"|"medium"|"low"
  }]
}

CRITICAL RULES — PHONES:
- Read EVERY person-name + phone pair on the card. Do not stop after the first.
- Put the primary/most prominent person (or first listed) in person + contact fields.
- Put ALL other named contacts in additional_contacts[] with their own mobile/office_phone.
- "mobile" = cell/personal number beside a name, or labeled M:/Mob:/Mobile:/Cell:
- "office_phone" = landline/office labeled Tel:/Ph:/O:/Office: or with STD code.
- "whatsapp" = ONLY if WhatsApp icon, "WA", "WhatsApp" text, or wa.me is printed next to that number.
- Do NOT put Instagram/social handles in phone fields. Instagram → online.instagram only.
- Do NOT copy the same number into both mobile and whatsapp unless both are explicitly printed that way.
- Preserve 10-digit Indian numbers as printed (spaces/dashes ok). Do not invent country codes.

NAMES & COMPANY:
- Distinguish person name vs company/brand name vs tagline vs designation.
- If only a brand/company appears (no person), set company.name and leave person.full_name null.
- Company taglines (e.g. "Home of Soft Ice Cream…") go in other.tagline or company.description, NOT full_name.

ADDRESS & EMAIL:
- Merge address lines from back of card into location.address; include city/state/PIN when visible.
- Email goes in contact.email only.

LOGO (logo_regions):
- Return tight bounding boxes around the company logo/brand mark (symbol + logotype).
- Exclude decorative photos, card edges, full backgrounds, and social icons.
- Prefer front image; use back only if logo appears there.
- Best logo first; max 4 regions. Include image: "front" or "back".

GENERAL:
- Do not invent data not visible on the card.
- Use null for missing fields.
- services: array of strings when listed.
- List low-confidence fields in confidence object.`;

const LOGO_REFINE_PROMPT = `Find the company logo/brand mark on this visiting card image.
Return ONLY JSON: { "logo_regions": [{ "x", "y", "width", "height", "label", "confidence": "high"|"medium"|"low" }] }
Rules:
- Tight box around logo only (graphic + company name if part of the mark).
- Exclude photos, people, QR codes, social icons, and card borders.
- Normalized 0-1 coordinates relative to this image.
- Max 3 regions, best first.`;

type VisionResponse = {
  person?: Record<string, string | null>;
  company?: Record<string, string | null>;
  contact?: Record<string, string | null>;
  online?: Record<string, string | null>;
  location?: Record<string, string | null>;
  other?: Record<string, string | null>;
  additional_contacts?: AdditionalContact[];
  confidence?: FieldConfidence;
  design?: CardDesignAnalysis & { style?: string };
  logo_regions?: LogoRegion[];
};

function parseAdditionalContacts(raw: unknown): AdditionalContact[] | null {
  return coerceAdditionalContacts(raw);
}

function flattenVisionResponse(raw: VisionResponse): {
  data: ExtractedContactData;
  confidence: FieldConfidence;
  design: CardDesignAnalysis | null;
  logoRegions: LogoRegion[];
} {
  const data: ExtractedContactData = {
    first_name: raw.person?.first_name ?? null,
    middle_name: raw.person?.middle_name ?? null,
    last_name: raw.person?.last_name ?? null,
    full_name: raw.person?.full_name ?? null,
    designation: raw.person?.designation ?? null,
    department: raw.person?.department ?? null,
    company_name: raw.company?.name ?? null,
    company_description: raw.company?.description ?? null,
    industry: raw.company?.industry ?? null,
    mobile: raw.contact?.mobile ?? null,
    office_phone: raw.contact?.office_phone ?? null,
    whatsapp: raw.contact?.whatsapp ?? null,
    email: raw.contact?.email ?? null,
    secondary_email: raw.contact?.secondary_email ?? null,
    website: raw.online?.website ?? null,
    instagram: raw.online?.instagram ?? null,
    facebook: raw.online?.facebook ?? null,
    linkedin: raw.online?.linkedin ?? null,
    twitter: raw.online?.twitter ?? null,
    youtube: raw.online?.youtube ?? null,
    address: raw.location?.address ?? null,
    city: raw.location?.city ?? null,
    state: raw.location?.state ?? null,
    country: raw.location?.country ?? null,
    postal_code: raw.location?.postal_code ?? null,
    tagline: raw.other?.tagline ?? null,
    services: Array.isArray(raw.other?.services) ? (raw.other.services as string[]) : null,
    additional_text: raw.other?.additional_text ?? null,
    additional_contacts: parseAdditionalContacts(raw.additional_contacts),
  };

  if (!data.full_name && (data.first_name || data.last_name)) {
    data.full_name = [data.first_name, data.middle_name, data.last_name].filter(Boolean).join(" ");
  }

  const normalized = reconcileExtractedPhones(normalizeExtractedData(data));

  return {
    data: normalized,
    confidence: raw.confidence ?? {},
    design: raw.design ?? null,
    logoRegions: dedupeLogoRegions(raw.logo_regions ?? []),
  };
}

async function callVisionJson(
  apiKey: string,
  model: string,
  content: { type: string; text?: string; image_url?: { url: string; detail: string } }[],
  maxTokens: number,
): Promise<unknown> {
  const res = await fetch(OPENAI_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      messages: [{ role: "user", content }],
      response_format: { type: "json_object" },
      max_tokens: maxTokens,
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Vision extraction failed: ${errText.slice(0, 200)}`);
  }

  const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const text = json.choices?.[0]?.message?.content ?? "{}";
  return JSON.parse(text);
}

async function refineLogoRegions(apiKey: string, model: string, frontImageUrl: string): Promise<LogoRegion[]> {
  try {
    const parsed = (await callVisionJson(
      apiKey,
      model,
      [
        { type: "text", text: LOGO_REFINE_PROMPT },
        { type: "image_url", image_url: { url: publicImageUrl(frontImageUrl), detail: "high" } },
      ],
      600,
    )) as { logo_regions?: LogoRegion[] };
    return dedupeLogoRegions((parsed.logo_regions ?? []).map((r) => ({ ...r, image: r.image ?? "front" })));
  } catch {
    return [];
  }
}

export async function extractFromCardImages(imageUrls: string[]): Promise<{
  data: ExtractedContactData;
  confidence: FieldConfidence;
  design: CardDesignAnalysis | null;
  logoRegions: LogoRegion[];
  source: "openai" | "fallback";
}> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    const colors = imageUrls[0] ? await extractDominantColors(imageUrls[0]) : null;
    return {
      data: {},
      confidence: {},
      design: colors
        ? { primary_color: colors.primary, secondary_color: colors.secondary, accent_color: colors.accent, style: "professional" }
        : null,
      logoRegions: [{ x: 0.05, y: 0.05, width: 0.35, height: 0.25, label: "Top-left", image: "front" }],
      source: "fallback",
    };
  }

  const imageNote =
    imageUrls.length > 1
      ? "Image 1 = FRONT of card. Image 2 = BACK of card. Merge both sides."
      : "Single card image provided.";
  const content: { type: string; text?: string; image_url?: { url: string; detail: string } }[] = [
    { type: "text", text: `${EXTRACTION_PROMPT}\n\n${imageNote}` },
  ];
  for (const url of imageUrls) {
    content.push({
      type: "image_url",
      image_url: { url: publicImageUrl(url), detail: "high" },
    });
  }

  const model = process.env.OPENAI_VISION_MODEL ?? "gpt-4o-mini";
  const parsed = (await callVisionJson(apiKey, model, content, 3500)) as VisionResponse;
  const flat = flattenVisionResponse(parsed);

  const refineLogos = process.env.OPENAI_LOGO_REFINE !== "false";
  if (refineLogos && imageUrls[0]) {
    const refined = await refineLogoRegions(apiKey, model, imageUrls[0]);
    if (refined.length > 0) {
      flat.logoRegions = dedupeLogoRegions([...refined, ...flat.logoRegions]);
    }
  }

  if (!flat.design?.primary_color && imageUrls[0]) {
    const colors = await extractDominantColors(imageUrls[0]);
    flat.design = { ...flat.design, ...colors, style: flat.design?.style ?? "professional" };
  }

  return { ...flat, source: "openai" };
}

export function generateBio(data: ExtractedContactData): string {
  const parts: string[] = [];
  if (data.designation) {
    parts.push(
      data.company_name ? `${data.designation} at ${data.company_name}` : data.designation,
    );
  } else if (data.company_name && !data.company_description?.trim()) {
    parts.push(data.company_name);
  }
  if (data.company_description) parts.push(data.company_description);
  else if (data.tagline) parts.push(data.tagline);
  if (data.industry) parts.push(`Industry: ${data.industry}.`);
  if (data.services?.length) parts.push(`Services: ${data.services.join(", ")}.`);
  if (data.city || data.state) {
    parts.push(`Based in ${[data.city, data.state].filter(Boolean).join(", ")}.`);
  }
  if (data.additional_contacts?.length) {
    const team = data.additional_contacts
      .map((c) => [c.full_name, c.mobile].filter(Boolean).join(" "))
      .filter(Boolean)
      .join("; ");
    if (team) parts.push(`Team: ${team}.`);
  }
  const bio = parts.join(" ").trim().slice(0, 500);
  if (bio) return bio;
  if (data.company_description?.trim()) return data.company_description.trim().slice(0, 500);
  if (data.tagline?.trim()) return data.tagline.trim().slice(0, 500);
  if (data.industry?.trim()) return data.industry.trim().slice(0, 500);
  return "";
}

export function validateExtracted(data: ExtractedContactData): { valid: boolean; warnings: string[] } {
  const warnings: string[] = [];
  if (!data.full_name?.trim() && !data.company_name?.trim()) {
    warnings.push("Name not detected — please enter manually.");
  }
  if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
    warnings.push("Email format looks invalid.");
  }
  const phoneFields = [
    data.mobile,
    data.office_phone,
    ...(data.additional_contacts ?? []).flatMap((c) => [c.mobile, c.office_phone]),
  ].filter(Boolean) as string[];
  if (phoneFields.length === 0) {
    warnings.push("No phone numbers detected.");
  }
  for (const phone of phoneFields) {
    if (phone.replace(/\D/g, "").length < 8) {
      warnings.push("A phone number may be incomplete.");
      break;
    }
  }
  return {
    valid: warnings.length === 0 || Boolean(data.full_name?.trim() || data.company_name?.trim()),
    warnings,
  };
}
