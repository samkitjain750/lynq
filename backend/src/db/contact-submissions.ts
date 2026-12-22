import { randomUUID } from "crypto";
import { query, queryOne } from "../lib/db.js";

export type ContactSubmission = {
  id: string;
  full_name: string;
  email: string;
  subject: string | null;
  category: string;
  message: string;
  status: "new" | "contacted" | "closed";
  created_at: Date;
  updated_at: Date;
};

export async function createSubmission(input: {
  fullName: string;
  email: string;
  subject?: string;
  category: string;
  message: string;
}): Promise<string> {
  const id = randomUUID();
  await query(
    `INSERT INTO contact_submissions (id, full_name, email, subject, category, message)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      id,
      input.fullName,
      input.email,
      input.subject ?? null,
      input.category,
      input.message,
    ],
  );
  return id;
}

export async function listSubmissions(status?: string): Promise<ContactSubmission[]> {
  if (status) {
    return query<ContactSubmission>(
      "SELECT * FROM contact_submissions WHERE status = ? ORDER BY created_at DESC",
      [status],
    );
  }
  return query<ContactSubmission>(
    "SELECT * FROM contact_submissions ORDER BY created_at DESC LIMIT 500",
  );
}

export async function updateSubmissionStatus(
  id: string,
  status: "new" | "contacted" | "closed",
): Promise<boolean> {
  const row = await queryOne<{ id: string }>(
    "SELECT id FROM contact_submissions WHERE id = ?",
    [id],
  );
  if (!row) return false;
  await query("UPDATE contact_submissions SET status = ? WHERE id = ?", [status, id]);
  return true;
}
