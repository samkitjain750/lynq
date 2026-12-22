# No-Breaking-Change Protocol

All new LINKLY platform features (partners, commissions, CRM, billing, QR v2) must be **additive**. Existing link-in-bio behavior stays unchanged unless explicitly approved.

## Frozen (do not modify behavior)

| Area | Routes / files |
|------|----------------|
| Auth | `/api/auth/*` |
| Profile | `/api/users/*` |
| Links | `/api/links/*` |
| Themes / Design | `/api/themes/*` |
| Socials | `/api/socials/*` |
| Subscribe | `/api/subscribers/*`, `/api/public/subscribe/*` |
| Public profile | `/api/public/profile/*`, `/:username` |
| Public link redirect | `/api/public/profile/:u/link/:slug`, `/:username/:slug` |
| Analytics (existing) | `/api/analytics/*`, click/view tracking |
| Upload | `/api/upload/*` |

## PR checklist (required before merge)

- [ ] No changes to existing API response shapes (only optional new fields allowed)
- [ ] No renames/removals of DB columns used by current app
- [ ] Migrations are `ADD` only (tables/columns/indexes), never `DROP`/`MODIFY` without approval
- [ ] New columns have defaults or are nullable
- [ ] New routes live under `/api/platform/*` or behind feature flags
- [ ] Feature flag defaults to **off** in production until QA sign-off
- [ ] `npm run test:regression` passes
- [ ] Manual smoke: login, links CRUD, design save, public profile, subscribe

## Where new features go

| Module | API prefix | Feature flag |
|--------|------------|--------------|
| Partner referrals | `/api/platform/referrals` | `ENABLE_PARTNER_PORTAL` |
| Commissions | `/api/platform/commissions` | `ENABLE_COMMISSION_LEDGER` |
| CRM leads | `/api/platform/leads` | `ENABLE_CRM` |
| QR v2 | `/api/platform/qr` | `ENABLE_QR_V2` |
| Subscriptions | `/api/platform/billing` | `ENABLE_BILLING` |

## Database rules

1. New tables only — prefix with clear names (`campus_partners`, `commission_ledger`, etc.)
2. `users.role` is optional metadata; default `owner` preserves current users
3. Never repurpose `links`, `themes`, or `subscribers` tables for new domains
4. Event/analytics for new modules → `platform_events` append-only log

## Feature flags

Set in `backend/.env`:

```env
ENABLE_PARTNER_PORTAL=false
ENABLE_COMMISSION_LEDGER=false
ENABLE_CRM=false
ENABLE_QR_V2=false
ENABLE_BILLING=false
```

When a flag is `false`, matching routes return `404` with `{ "error": "Feature not enabled" }` — existing clients are unaffected.

## Versioning

- Current APIs remain unversioned (`/api/...`) for backward compatibility
- New platform APIs use `/api/platform/...`
- Future breaking changes require `/api/v2/...` and a deprecation window
