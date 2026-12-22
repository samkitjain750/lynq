# LYNQ UI Kit

Premium SaaS component specifications. Implement with shadcn/ui + Tailwind tokens in `frontend/src/styles.css`.

## Buttons

| Variant | Background | Text | Border | Use |
|---------|------------|------|--------|-----|
| **Primary** | `var(--lynq-gradient-primary)` | `#FFFFFF` | none | Main CTAs |
| **Secondary** | `rgb(255 255 255 / 0.06)` | `#FFFFFF` | `1px solid rgb(255 255 255 / 0.1)` | Secondary actions |
| **Ghost** | transparent | `#CBD5E1` | none | Tertiary / toolbar |
| **Danger** | `var(--lynq-red-500)` | `#FFFFFF` | none | Destructive |

**Sizes:** `sm` 32px · `md` 36px · `lg` 44px · `icon` 36×36  
**Radius:** `10px` (md) · `12px` (lg)  
**Font:** Sora 600 · 14px (md)

```css
.lynq-btn-primary {
  background: var(--lynq-gradient-primary);
  box-shadow: 0 0 24px rgb(74 108 255 / 0.25);
}
```

## Inputs

- Height: 40px (text/search/select) · 96px min (textarea)
- Background: `rgb(255 255 255 / 0.04)` on dark · `#FFFFFF` on light
- Border: `1px solid rgb(255 255 255 / 0.08)`
- Focus ring: `0 0 0 3px rgb(74 108 255 / 0.35)`
- Placeholder: `var(--lynq-slate-400)`

## Cards

| Type | Padding | Radius | Background |
|------|---------|--------|------------|
| Analytics | 20px | 14px | `rgb(255 255 255 / 0.03)` + subtle border |
| User | 16px | 12px | `var(--lynq-slate-900)` |
| Dashboard | 24px | 16px | glass: `backdrop-blur-xl` + `rgb(15 23 42 / 0.6)` |

Metric cards: large number (`lynq-metric`), label in `lynq-section-label`, optional sparkline in accent gradient.

## Tables

- Header: uppercase 11px · `var(--lynq-slate-400)` · 600 weight
- Row height: 52px
- Hover: `rgb(255 255 255 / 0.03)`
- Divider: `rgb(255 255 255 / 0.06)`

## Plan Badges

| Plan | Background | Text |
|------|------------|------|
| Free | `var(--lynq-slate-800)` | `var(--lynq-slate-300)` |
| Pro | `linear-gradient(135deg, #4A6CFF, #7A3CFF)` | `#FFFFFF` |
| Business | `var(--lynq-slate-900)` + purple border | `var(--lynq-violet-300)` |
| Enterprise | `#050816` + gold accent border | `#FCD34D` |

## Dashboard Sidebar

- Width: 260px
- Background: `#050816`
- Active item: gradient pill `rgb(74 108 255 / 0.15)` + left accent bar `var(--lynq-blue-500)`
- Icons: 18px Lucide, stroke 1.75
- Section labels: `lynq-section-label`

## Glass Effect

```css
.lynq-glass {
  background: rgb(15 23 42 / 0.55);
  backdrop-filter: blur(16px);
  border: 1px solid rgb(255 255 255 / 0.08);
}
```
