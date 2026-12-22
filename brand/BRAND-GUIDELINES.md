# LYNQ Brand Guidelines

**Version 1.0** · [ly-nq.it](https://ly-nq.it)

LYNQ is a premium digital identity platform — not a link-in-bio toy. The brand should feel like **Stripe**, **Linear**, **Notion**, **Vercel**, and **Framer**: confident, minimal, technical, and built to scale.

---

## 1. Brand Foundation

### Name
**LYNQ** — always uppercase in wordmark applications. Pronounced “link.”

### Domain
**ly-nq.it** — primary public URL. API: **api.ly-nq.it**.

### Personality
| We are | We are not |
|--------|------------|
| Premium | Playful / gimmicky |
| Modern & tech-forward | Generic creator-tool aesthetic |
| Minimal & trustworthy | Busy gradients and clipart |
| Creator-focused | Influencer-only positioning |
| Enterprise-ready | Startup-hobby energy |

### Taglines (approved)
- **Just LYNQ It.** — primary marketing line
- One Profile. Unlimited Possibilities.
- Connect Everything.
- Grow Everywhere.
- Your Digital Headquarters.
- Link Everything. Switch Anything.

Use **one** tagline per surface. Hero = “Just LYNQ It.” or “Your Digital Headquarters.”

### Product scope
Link in Bio · Digital Business Cards · QR Studio · CRM · Analytics · Creator Tools · Partner Program

---

## 2. Logo System

### Concept
The **Q** contains an **interlocking chain link** symbol:
- **Chain** = connection between profiles, links, channels, and business tools
- **Q** = routing, switching, and digital identity endpoints

The icon must work **without text** at favicon and app-icon sizes.

### Logo files (`brand/logos/`)

| File | Use |
|------|-----|
| `lynq-icon.svg` | Icon only — favicon source, app chrome, avatars |
| `lynq-logo-primary.svg` | Default horizontal lockup (dark backgrounds) |
| `lynq-logo-dark.svg` | Horizontal on dark `#050816` |
| `lynq-logo-light.svg` | Horizontal on light backgrounds |
| `lynq-logo-vertical.svg` | Stacked — splash screens, print |
| `lynq-logo-mono-dark.svg` | Single-color on light |
| `lynq-logo-mono-light.svg` | Single-color on dark |

### Clear space
Minimum clear space around the logo = **height of the Q icon** on all sides. No text, UI, or imagery inside this zone.

### Minimum sizes
| Application | Minimum |
|-------------|---------|
| Icon only | 16×16 px (favicon) |
| Icon only (print) | 8 mm |
| Horizontal lockup | 80 px width digital · 25 mm print |
| Vertical lockup | 64 px width digital |

Below minimum size, use **icon only** — never compress the wordmark.

### Logo don’ts
- Don’t rotate, skew, or stretch
- Don’t change gradient angle arbitrarily
- Don’t place on low-contrast backgrounds
- Don’t add drop shadows outside approved UI glow
- Don’t replace the chain with a generic link emoji
- Don’t use “Linkly” or lowercase “lynq” in customer-facing lockups

---

## 3. Color System

### Core palette

| Token | Hex | Role |
|-------|-----|------|
| Cyan | `#3CCBFF` | Gradient start, highlights |
| Blue | `#4A6CFF` | Primary actions, links |
| Purple | `#7A3CFF` | Gradient end, premium accent |
| Dark BG | `#050816` | App shell, hero, sidebar |
| Secondary BG | `#0F172A` | Cards, elevated surfaces |
| Text Primary | `#FFFFFF` | Headlines on dark |
| Text Secondary | `#CBD5E1` | Body, captions on dark |
| Accent Purple | `#A855F7` | Badges, highlights |
| Success | `#22C55E` | Confirmations, growth metrics |
| Warning | `#F59E0B` | Alerts, pending states |
| Error | `#EF4444` | Errors, destructive |

### Primary gradient
```css
linear-gradient(135deg, #3CCBFF 0%, #4A6CFF 50%, #7A3CFF 100%)
```
Use for: primary buttons, hero accents, active nav pills, marketing CTAs. **Never** as large flat background fills — pair with dark `#050816`.

### Full scales
Complete 50–900 scales live in `brand/tokens/colors.css`:
- Cyan, Blue, Purple (brand)
- Slate (neutral / surfaces)
- Violet (accent)
- Green, Amber, Red (semantic)

### Color usage rules
1. **Dark-first UI** — dashboard and marketing heroes use `#050816` / `#0F172A`
2. **Gradient sparingly** — buttons, borders, glows; not full-page backgrounds
3. **Semantic colors** — only for status; never decorative
4. **Contrast** — body text on dark ≥ 4.5:1 (`#CBD5E1` on `#050816` ✓)

---

## 4. Typography

### Primary: **Sora**
Weights: 400 Regular · 500 Medium · 600 SemiBold · 700 Bold

### Fallback: **Inter**
System UI stack after Sora.

### Type scale

| Role | Size | Weight | Tracking |
|------|------|--------|----------|
| Hero | clamp(44px–72px) | 700 | -0.03em |
| H1 | 36px | 700 | -0.025em |
| H2 | 30px | 600 | -0.02em |
| H3 | 24px | 600 | -0.015em |
| Page title (dashboard) | 24px | 600 | -0.02em |
| Section label | 14px | 600 | +0.04em, uppercase |
| Body | 14px | 400 | normal |
| Caption | 12px | 500 | normal |
| Button | 14px | 600 | normal |
| Metric (analytics) | 28px | 700 | -0.02em |

### Rules
- Headlines: Sora 600–700, tight tracking
- UI labels: Sora 600, uppercase section labels only for nav groups
- Long body copy: Inter or Sora 400 at 14–16px
- **LYNQ** wordmark: Sora 700, +0.12em letter-spacing

---

## 5. UI Design System

See `brand/ui-kit/README.md` for component specs.

### Style direction
- Soft gradients and **subtle glow** (`box-shadow: 0 0 40px rgb(74 108 255 / 0.35)`)
- Generous spacing (4px base unit)
- Rounded corners: 10–16px cards, 10px buttons
- Minimal borders: `1px solid rgb(255 255 255 / 0.08)` on dark
- Glass panels where appropriate (`backdrop-blur` + translucent slate)

### Components
**Buttons:** Primary (gradient) · Secondary (ghost border) · Ghost · Danger  
**Inputs:** Text · Search · Select · Textarea — 40px height, focus ring in brand blue  
**Cards:** Analytics · User · Dashboard  
**Tables:** User · Billing · Partner — 52px rows, subtle hover  
**Badges:** Free · Pro · Business · Enterprise

### Radius tokens
`6` · `10` · `14` · `18` · `24` · `full`

---

## 6. Dashboard Style

Reference: **Linear**, **Stripe Dashboard**, **Vercel**.

### Sidebar
- Background: `#050816`
- Width: 260px
- Active item: gradient pill + 2px left accent `#4A6CFF`
- Icons: Lucide 18px, stroke 1.75
- No heavy borders — separation via background shift

### Content area
- Background: `#0F172A` or subtle gradient to `#050816`
- Page title + description header pattern
- Cards on elevated slate surfaces

### What to avoid
- Bright white sidebars (Linktree pattern)
- Rainbow link buttons as default chrome
- Oversized rounded “pill everything” mobile-first clutter

---

## 7. Landing Page Style

### Sections (order)
1. **Hero** — headline, subcopy, username CTA, product screenshot
2. **Features** — grid of platform capabilities
3. **Analytics preview** — dashboard mock / metrics
4. **Digital business card** — contact card preview
5. **QR Studio** — QR customization preview
6. **Partner program** — referral / commission story
7. **Pricing** — plan comparison
8. **FAQ** — accordion
9. **Footer** — links, legal, social

### Visual treatment
- Dark hero with radial gradient glow (cyan → blue → purple at 15–25% opacity)
- Glass feature cards
- Product UI screenshots with subtle perspective shadow
- No stock “creator on phone” cliché photography

---

## 8. Favicon

**File:** `brand/icons/favicon.svg`

- Q + chain only, **no text**
- Dark `#050816` background, gradient Q, white chain
- Must read at **16×16**, **32×32**, **64×64**
- Test on both light and dark browser chrome

Deploy as:
```html
<link rel="icon" type="image/svg+xml" href="/brand/icons/favicon.svg" />
```

---

## 9. App Icons

**File:** `brand/icons/app-icon.svg`

| Platform | Size | Notes |
|----------|------|-------|
| iOS | 1024×1024 | Export from app-icon.svg |
| Android | 512×512 | Adaptive icon foreground |
| PWA | 192, 512 | `manifest.json` icons |

- Rounded corners: iOS ~22% radius (system masks)
- Gradient background cyan → purple
- White Q + chain centered
- No wordmark inside icon

---

## 10. Social Media

### Profile avatar
**File:** `brand/icons/social-avatar.svg` — 400×400, full gradient fill, white mark.

### Cover / banner
- Dark `#050816` base
- Left-aligned horizontal logo
- Tagline in `#CBD5E1`
- Optional product screenshot right-aligned
- Safe zone: keep logo and text within center 80%

### Post templates
- Use dark backgrounds by default
- One accent gradient element per post
- Sora for headlines, Inter for body in carousels

---

## 11. Business Card

**Template:** `brand/templates/business-card.svg`

- Size: 3.5" × 2" (420×240 SVG base)
- Dark gradient background
- Left accent bar in brand gradient
- Icon + LYNQ wordmark
- Name, title, contact, `ly-nq.it/username`

Print: CMYK-adjust purple/blue; prefer matte black stock.

---

## 12. Email Signature

**Template:** `brand/templates/email-signature.html`

- Avatar icon 56px, rounded 12px
- Left accent bar `#4A6CFF`
- Sora for name, Inter for details
- Link color `#4A6CFF` / profile `#7A3CFF`

---

## 13. File Index

```
brand/
├── BRAND-GUIDELINES.md      ← this document
├── logos/                   ← all logo variants (SVG)
├── icons/                   ← favicon, app, social (SVG)
├── tokens/
│   ├── colors.css           ← full color scales
│   ├── typography.css       ← type system
│   └── design-tokens.json   ← machine-readable tokens
├── ui-kit/README.md         ← component specifications
└── templates/
    ├── business-card.svg
    └── email-signature.html
```

Frontend integration: `frontend/public/brand/` (deployed assets) · `frontend/src/lib/branding.ts` · `LynqLogo` component.

---

## 14. Quick Reference

| Item | Value |
|------|-------|
| Brand | LYNQ |
| Domain | ly-nq.it |
| Primary font | Sora |
| Dark background | #050816 |
| Primary gradient | #3CCBFF → #4A6CFF → #7A3CFF |
| Primary CTA | Gradient button, white text |
| Icon | Q with interlocking chain |

**When in doubt:** choose the more restrained, more technical, more premium option.
