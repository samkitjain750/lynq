import { randomUUID } from "crypto";
import { query, queryOne } from "../../lib/db.js";

export type SubscriptionPlan = {
  id: string;
  slug: string;
  name: string;
  price_cents: number;
  currency: string;
  interval_months: number;
  features_json: unknown;
  active: number;
};

export type UserSubscription = {
  id: string;
  user_id: string;
  plan_id: string;
  status: string;
  starts_at: Date;
  ends_at: Date | null;
};

export async function listActivePlans(): Promise<SubscriptionPlan[]> {
  return query<SubscriptionPlan>(
    "SELECT * FROM subscription_plans WHERE active = 1 ORDER BY price_cents ASC",
  );
}

export async function getUserSubscription(userId: string): Promise<
  (UserSubscription & { plan_slug: string; plan_name: string }) | null
> {
  return queryOne(
    `SELECT us.*, sp.slug AS plan_slug, sp.name AS plan_name
     FROM user_subscriptions us
     JOIN subscription_plans sp ON sp.id = us.plan_id
     WHERE us.user_id = ? AND us.status = 'active'
     ORDER BY us.starts_at DESC
     LIMIT 1`,
    [userId],
  );
}

export async function getPlanBySlug(slug: string): Promise<SubscriptionPlan | null> {
  return queryOne<SubscriptionPlan>(
    "SELECT * FROM subscription_plans WHERE slug = ? AND active = 1",
    [slug],
  );
}

export async function assignSubscription(userId: string, planId: string): Promise<string> {
  const id = randomUUID();
  await query(
    `UPDATE user_subscriptions SET status = 'cancelled' WHERE user_id = ? AND status = 'active'`,
    [userId],
  );
  await query(
    `INSERT INTO user_subscriptions (id, user_id, plan_id, status, starts_at)
     VALUES (?, ?, ?, 'active', NOW())`,
    [id, userId, planId],
  );
  return id;
}
