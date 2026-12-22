import * as users from "../../db/users.js";
import type { DuplicateMatch, ExtractedContactData } from "./types.js";

function normalizePhone(phone: string | null | undefined): string {
  return (phone ?? "").replace(/\D/g, "");
}

export async function findDuplicateProfiles(data: ExtractedContactData): Promise<DuplicateMatch[]> {
  const matches: DuplicateMatch[] = [];

  if (data.email?.trim()) {
    const user = await users.findUserByEmail(data.email.trim());
    if (user) {
      matches.push({
        user_id: user.id,
        username: user.username,
        display_name: user.display_name,
        email: user.email,
        match_reason: "email",
        score: 100,
      });
    }
  }

  const phones = [data.mobile, data.whatsapp, data.office_phone].map(normalizePhone).filter((p) => p.length >= 8);
  for (const phone of phones) {
    const rows = await users.findUsersByPhoneDigits?.(phone);
    if (rows) {
      for (const user of rows) {
        if (!matches.some((m) => m.user_id === user.id)) {
          matches.push({
            user_id: user.id,
            username: user.username,
            display_name: user.display_name,
            email: user.email,
            match_reason: "phone",
            score: 90,
          });
        }
      }
    }
  }

  if (data.full_name?.trim() && data.company_name?.trim()) {
    const rows = await users.findUsersByNameAndCompany?.(data.full_name.trim(), data.company_name.trim());
    if (rows) {
      for (const user of rows) {
        if (!matches.some((m) => m.user_id === user.id)) {
          matches.push({
            user_id: user.id,
            username: user.username,
            display_name: user.display_name,
            email: user.email,
            match_reason: "name_company",
            score: 70,
          });
        }
      }
    }
  }

  return matches.sort((a, b) => b.score - a.score);
}
