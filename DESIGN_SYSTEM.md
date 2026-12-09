# CivicProof Design System

A single, premium visual language for every CivicProof surface. The system is
defined once in `src/index.css` (Tailwind v4 CSS-first tokens) and consumed
through reusable components. Pages should compose these primitives rather than
inventing local styles.

**Principles**

1. **Trust through restraint.** Quiet elevation, generous whitespace and a
   forest-and-mint palette signal financial security and civic seriousness.
2. **Transparency reads as clarity.** Verification, funding and completion
   states always carry a semantic badge, not a color alone.
3. **One system, everywhere.** No page-level palettes, radii or fonts.
4. **Motion is confirmation, never decoration.** Subtle, fast, and fully
   disabled when the user prefers reduced motion.

---

## Palette

The exact brand palette, mapped to Tailwind tokens in `src/index.css`.

| Token | Hex | Role |
| --- | --- | --- |
| `pine-950` | `#0B241E` | Deepest dark panel / overlay |
| `pine-900` / `brand-900` | `#102F29` | Deep forest, dark hero |
| `brand-800` / `pine-800` | `#153F35` | Primary forest, primary buttons |
| `mint` / `brand-50` | `#E8F3EC` | Soft mint surfaces, secondary buttons |
| `lime-400` | `#C7ED75` | Accent, focus warmth, dark-panel highlights |
| `canvas` | `#F7F8F5` | Warm off-white app background |
| `surface` | `#FFFFFF` | Cards, modals, inputs |
| `ink` | `#17241F` | Primary text |
| `muted` | `#75827A` | Secondary text |
| `line` | `#E7EBE5` | Borders and dividers |
| `warning-500` | `#E9A23B` | Pending / caution |
| `danger-500` | `#D9534F` | Errors, disputes, destructive actions |
| `success-500` | `#24865B` | Verified / completed |

`gold-*` remains as a **compatibility alias** for the lime scale so early
components keep working. New work should use `lime-*` directly.

### Usage rules

- Forest (`brand-800`/`pine-800`) is the primary action and dark-panel color.
- Mint is the supporting surface; lime is a **highlight**, never a large fill
  behind body text.
- Status is never communicated by color alone — pair it with a label and icon
  or dot.

---

## Typography

| Role | Font | Utility |
| --- | --- | --- |
| Display / hero | Manrope Variable | `type-display` |
| Page title | Manrope Variable | `type-page-title` |
| Section title | Manrope Variable | `type-section-title` |
| Card title | Manrope Variable | `type-card-title` |
| Body & UI | Inter Variable | default `font-sans` |
| Eyebrow label | Inter Variable | `type-eyebrow` |
| Metric / number | Manrope Variable | `type-metric` |

Both fonts are self-hosted through `@fontsource-variable/*` (OFL-1.1) and
imported in `src/main.jsx`. Headings use tight negative tracking; body copy
uses Inter with `text-wrap: pretty`.

---

## Spacing, radius and elevation

- **Spacing** follows Tailwind's 4 px scale. Page rhythm: `gap-3`/`gap-4`
  between cards, `mt-10`–`mt-16` between major sections.
- **Radius**: controls `rounded-xl` (12 px), cards `rounded-2xl` (16 px),
  hero/panels `rounded-3xl` (24 px), pills `rounded-full`, modals `rounded-3xl`.
- **Elevation**: three shadows only —
  - `shadow-soft` — resting cards
  - `shadow-lift` — hover / modals / popovers
  - `shadow-panel` — dark forest panels
  - `shadow-button` — primary buttons

---

## Components

All live in `src/components/` and are the canonical implementation.

### Button — `common/Button.jsx`

Variants: `primary`, `secondary`, `outline`, `destructive` (alias `danger`),
plus `lime`, `subtle`, `ghost`, `dark`, `link`.
Sizes: `xs`, `sm`, `md`, `lg`, `icon`. Supports `loading`, `fullWidth`, and
`disabled`. Motion: 1 px lift on hover, 0.985 scale on tap.

Use `buttonStyles({ variant, size })` on `<Link>` elements for identical
styling without a button element.

### Badge / StatusBadge — `common/Badge.jsx`

Tones: `neutral`, `brand`, `mint`, `lime`, `success`, `warning`, `danger`,
`info`, `outline`, `dark`, `darkBrand`, plus lifecycle tones.

`StatusBadge` is the required component for project lifecycle:

| `status` | Label | Tone |
| --- | --- | --- |
| `funding` | Funding | mint / brand |
| `verification` | Verification | info |
| `dispute` | Dispute | danger |
| `completed` | Completed | success |

```jsx
<StatusBadge status="verification" />
```

### Card — `common/Card.jsx`

Surface container with the standard border, radius, and `shadow-soft`. Pass
`interactive` for the shared hover lift used on cards that link somewhere.

### Form controls — `common/FormField.jsx`

`FormField`, `Input`, `Textarea`, `Select`. Inputs/selects are 44 px tall,
12 px radius, with brand focus rings and danger invalid states. `FormField`
wires `id`, `aria-describedby`, required/optional labels, hints and errors.

> Project creation stays **gated** in Stage 1; these primitives are ready for
> the escrow stage but are not wired to a live transaction yet.

### Dropdown — `common/Dropdown.jsx`

Animated popover for menus (used by the network switcher in `Topbar`).
Handles outside-click, `Escape`, `aria-expanded`/`aria-controls`, and
reduced-motion. Compose with `DropdownItem`, `DropdownLabel`,
`DropdownSeparator`.

### Modal — `common/Modal.jsx`

Portal-based dialog with focus trap, `Escape` close, scroll lock and
reduced-motion-aware entrance/exit.

### EmptyState — `common/EmptyState.jsx`

The honest empty-state pattern: eyebrow, icon, title, description and action.
Used wherever real on-chain data does not exist yet.

### Layout — `layout/`

- `AppLayout` — shell, sidebar, topbar, page transition wrapper
- `PageContainer` — max-width and responsive padding
- `PageHeader` — eyebrow, title, description, actions
- `SectionHeader` / `common/SectionHeader.jsx` — section title + action
- `StatCard` — metric with optional icon and tone

---

## Motion

Defined in `src/components/motion/MotionPrimitives.jsx` and Framer Motion.

| Need | Use |
| --- | --- |
| Fade + upward reveal on scroll | `<Reveal>` |
| Staggered card collections | `<StaggerGroup>` + `<StaggerItem>` |
| Route/page transitions | `<PageTransition>` (keyed by pathname in `AppLayout`) |
| Window entrance/exit | `AnimatePresence` + `motion` in `Modal`/`Dropdown` |
| Button & card hover | component-level `whileHover` / CSS transitions |

- `App.jsx` wraps the app in `<MotionConfig reducedMotion="user">`.
- Each animated component also checks `useReducedMotion()`.
- `src/index.css` contains a global `@media (prefers-reduced-motion: reduce)`
  fallback that collapses animation and transition durations.
- Motion stays short (≈0.2–0.45 s) with an `easeOut` curve; nothing loops
  except explicit loading spinners and the live-network ping.

---

## Accessibility

- Visible `focus-visible` ring on all interactive elements (`brand-600`).
- Semantic status labels accompany color.
- Touch targets are at least 40–44 px.
- Dark panels use white at ≥ 40% opacity for supporting copy to keep contrast.
- Motion respects `prefers-reduced-motion`.

---

## Do / Don't

**Do**

- Compose `Button`, `Card`, `Badge`, `PageHeader`, `SectionHeader`, `StatCard`.
- Use `type-*` utilities for headings and metrics.
- Keep one accent highlight per view.

**Don't**

- Introduce new hex colors, radii or shadows in a page file.
- Use lime as a large background behind body copy.
- Convey funding/verification/dispute/completed state with color alone.
- Add decorative motion that ignores reduced-motion preferences.
