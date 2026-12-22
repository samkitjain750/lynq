UPDATE subscription_plans
SET features_json = JSON_ARRAY(
  'Basic link page',
  'Unlimited links',
  'Basic analytics',
  'Social links'
)
WHERE slug = 'free';

UPDATE subscription_plans
SET features_json = JSON_ARRAY(
  'Everything in Free',
  'CRM lead inbox',
  'QR Studio',
  'Partner referral eligibility',
  'Priority support'
)
WHERE slug = 'pro';

UPDATE subscription_plans
SET features_json = JSON_ARRAY(
  'Everything in Pro',
  'Advanced analytics',
  'Commission-ready partner referrals',
  'Business growth modules',
  'Priority onboarding support'
)
WHERE slug = 'business';
