-- Seed default subscription plans (idempotent inserts)

INSERT INTO subscription_plans (id, slug, name, price_cents, currency, interval_months, features_json, active)
SELECT '11111111-1111-1111-1111-111111111101', 'free', 'Free', 0, 'INR', 1,
  JSON_ARRAY('Link-in-bio', 'Basic analytics', 'Subscribe block'), 1
WHERE NOT EXISTS (SELECT 1 FROM subscription_plans WHERE slug = 'free');

INSERT INTO subscription_plans (id, slug, name, price_cents, currency, interval_months, features_json, active)
SELECT '11111111-1111-1111-1111-111111111102', 'pro', 'Pro', 49900, 'INR', 1,
  JSON_ARRAY('Everything in Free', 'CRM leads', 'QR studio', 'Priority support'), 1
WHERE NOT EXISTS (SELECT 1 FROM subscription_plans WHERE slug = 'pro');

INSERT INTO subscription_plans (id, slug, name, price_cents, currency, interval_months, features_json, active)
SELECT '11111111-1111-1111-1111-111111111103', 'business', 'Business', 99900, 'INR', 1,
  JSON_ARRAY('Everything in Pro', 'Team seats', 'Custom domain', 'Advanced analytics'), 1
WHERE NOT EXISTS (SELECT 1 FROM subscription_plans WHERE slug = 'business');
