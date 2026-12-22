import { api } from "@/lib/api";
import type {
  CardListItem,
  CardRecord,
  CardScannerStats,
  DuplicateMatch,
  ExtractedContactData,
} from "./types";
import { sanitizeExtractedPayload } from "./sanitize-extracted";

export async function fetchCardScannerStats() {
  const { data } = await api.get<{ stats: CardScannerStats; recent: CardListItem[] }>(
    "/platform/card-scanner/stats",
  );
  return data;
}

export async function fetchCards(params?: { q?: string; status?: string; whatsapp_status?: string }) {
  const { data } = await api.get<{ cards: CardListItem[] }>("/platform/card-scanner/cards", { params });
  return data.cards;
}

export async function createCardSession() {
  const { data } = await api.post<{ id: string }>("/platform/card-scanner/cards");
  return data.id;
}

export async function fetchCard(id: string) {
  const { data } = await api.get<CardRecord>(`/platform/card-scanner/cards/${id}`);
  return data;
}

export async function uploadCardImage(cardId: string, side: "front" | "back", file: File) {
  const form = new FormData();
  form.append("file", file);
  form.append("side", side);
  const { data } = await api.post<{ side: string; url: string }>(
    `/platform/card-scanner/cards/${cardId}/upload`,
    form,
    { timeout: 120_000, maxBodyLength: 20 * 1024 * 1024, maxContentLength: 20 * 1024 * 1024 },
  );
  return data;
}

export async function processCard(cardId: string) {
  const { data } = await api.post<{ card: CardRecord; duplicates?: DuplicateMatch[]; warnings?: string[] }>(
    `/platform/card-scanner/cards/${cardId}/process`,
  );
  return data;
}

export async function updateExtracted(cardId: string, payload: Partial<ExtractedContactData>) {
  const { data } = await api.put<CardRecord>(
    `/platform/card-scanner/cards/${cardId}/extracted`,
    sanitizeExtractedPayload(payload),
  );
  return data;
}

export async function selectLogo(cardId: string, logoId: string) {
  const { data } = await api.post<CardRecord>(`/platform/card-scanner/cards/${cardId}/select-logo`, { logo_id: logoId });
  return data;
}

export async function uploadCustomLogo(cardId: string, file: File) {
  const form = new FormData();
  form.append("file", file);
  const { data } = await api.post<CardRecord>(`/platform/card-scanner/cards/${cardId}/upload-logo`, form, {
    timeout: 120_000,
    maxBodyLength: 20 * 1024 * 1024,
    maxContentLength: 20 * 1024 * 1024,
  });
  return data;
}

export async function cropLogoFromCard(
  cardId: string,
  payload: { side: "front" | "back"; x: number; y: number; width: number; height: number },
) {
  const { data } = await api.post<CardRecord>(`/platform/card-scanner/cards/${cardId}/crop-logo`, payload);
  return data;
}

export async function createProfileFromCard(
  cardId: string,
  opts: { email: string; username: string; use_existing_user_id?: string | null },
) {
  const { data } = await api.post<{
    profile_url: string;
    username: string;
    email: string;
    temporary_password: string | null;
    activation_url: string;
    card: CardRecord;
  }>(`/platform/card-scanner/cards/${cardId}/create-profile`, {
    email_override: opts.email.trim(),
    username_override: opts.username.trim().toLowerCase(),
    use_existing_user_id: opts.use_existing_user_id ?? null,
  });
  return data;
}

export async function sendWhatsApp(cardId: string, phone?: string) {
  const { data } = await api.post<{ wa_url?: string; delivery: { status: string } }>(
    `/platform/card-scanner/cards/${cardId}/whatsapp`,
    phone ? { phone } : {},
  );
  return data;
}

export async function confirmWhatsAppSent(cardId: string) {
  await api.post(`/platform/card-scanner/cards/${cardId}/whatsapp/confirm`);
}

export async function fetchDuplicates(cardId: string) {
  const { data } = await api.get<{ duplicates: DuplicateMatch[] }>(
    `/platform/card-scanner/cards/${cardId}/duplicates`,
  );
  return data.duplicates;
}

export async function regenerateCredentials(cardId: string) {
  const { data } = await api.post<{ temporary_password: string; activation_url: string }>(
    `/platform/card-scanner/cards/${cardId}/regenerate-credentials`,
  );
  return data;
}

export async function repairCardProfile(cardId: string) {
  const { data } = await api.post<CardRecord>(`/platform/card-scanner/cards/${cardId}/repair-profile`);
  return data;
}

export async function deleteCard(cardId: string) {
  await api.delete(`/platform/card-scanner/cards/${cardId}`);
}
