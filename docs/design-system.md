---
name: Nourish
description: Calm, evidence-backed wellness tools for personal, professional, and client contexts.
colors:
  paper: "#f7faf8"
  surface: "#ffffff"
  surface-strong: "#ecf5f0"
  ink: "#15221c"
  ink-soft: "#53675d"
  line: "#d9e5df"
  line-strong: "#b9cec3"
  leaf: "#087f5b"
  leaf-deep: "#07533f"
  leaf-soft: "#d9f5e8"
  professional-indigo: "#4d50a8"
  professional-indigo-soft: "#ececff"
  client-rose: "#b93e72"
  client-rose-soft: "#ffe8f1"
  attention-amber: "#a45a0a"
  attention-amber-soft: "#fff0d6"
  danger: "#b42318"
  dark-paper: "#07110d"
  dark-surface: "#0d1a14"
  dark-surface-strong: "#14271e"
  dark-ink: "#eff9f3"
  dark-ink-soft: "#a7bdb2"
  dark-line: "#243b31"
  dark-line-strong: "#3d5c4e"
  dark-leaf: "#54d69d"
  dark-leaf-deep: "#84e9b9"
  dark-leaf-soft: "#123d2c"
  dark-professional-indigo: "#a9acff"
  dark-professional-indigo-soft: "#242650"
  dark-client-rose: "#ff9cc4"
  dark-client-rose-soft: "#4b1e33"
  dark-attention-amber: "#ffc470"
  dark-attention-amber-soft: "#432d14"
  dark-danger: "#ff9387"
typography:
  display:
    fontFamily: "Manrope Variable, Avenir Next, sans-serif"
    fontSize: "clamp(3.2rem, 7vw, 6rem)"
    fontWeight: 720
    lineHeight: 0.95
    letterSpacing: "-0.04em"
  headline:
    fontFamily: "Manrope Variable, Avenir Next, sans-serif"
    fontSize: "clamp(2.35rem, 4vw, 4.8rem)"
    fontWeight: 720
    lineHeight: 0.98
    letterSpacing: "-0.04em"
  title:
    fontFamily: "Avenir Next, Segoe UI, sans-serif"
    fontSize: "20px"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.025em"
  body:
    fontFamily: "Avenir Next, Segoe UI, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.55
    letterSpacing: "normal"
  label:
    fontFamily: "Avenir Next, Segoe UI, sans-serif"
    fontSize: "12px"
    fontWeight: 700
    lineHeight: 1.4
    letterSpacing: "normal"
rounded:
  xs: "5px"
  sm: "10px"
  control: "12px"
  panel: "14px"
  pill: "999px"
spacing:
  xs: "8px"
  sm: "12px"
  md: "16px"
  lg: "20px"
  xl: "24px"
  2xl: "32px"
  3xl: "40px"
components:
  button-primary:
    backgroundColor: "{colors.leaf}"
    textColor: "#ffffff"
    rounded: "{rounded.control}"
    padding: "10px 16px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.leaf-deep}"
    textColor: "#ffffff"
    rounded: "{rounded.control}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "10px 16px"
    height: "44px"
  panel:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.panel}"
    padding: "24px"
  field:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "11px"
    padding: "12px 13px"
    height: "46px"
  status-ready:
    backgroundColor: "{colors.leaf-soft}"
    textColor: "{colors.leaf-deep}"
    rounded: "{rounded.pill}"
    padding: "4px 9px"
    height: "26px"
  status-attention:
    backgroundColor: "{colors.attention-amber-soft}"
    textColor: "{colors.attention-amber}"
    rounded: "{rounded.pill}"
    padding: "4px 9px"
    height: "26px"
  status-info:
    backgroundColor: "{colors.professional-indigo-soft}"
    textColor: "{colors.professional-indigo}"
    rounded: "{rounded.pill}"
    padding: "4px 9px"
    height: "26px"
---

# Design System: Nourish

## Overview

**Creative North Star: "The Quiet Care Ledger"**

Nourish pairs the reassurance of a wellness product with the clarity of a working care record. Warm green gives the product its shared identity. Thin rules, measured spacing, plain panels, and tabular numerals make plans, evidence, progress, and tasks easy to scan without making care feel clinical.

The three portal contexts share one shell and component language. Personal uses leaf green, Professional uses indigo, and Client uses rose for active navigation and progress. These accents mark context, not identity, and never replace the semantic colors for readiness, attention, or danger. Light and dark themes keep the same hierarchy by remapping the CSS custom properties instead of changing component structure.

Copy is calm, direct, and bounded. Demo data, draft state, privacy, professional approval, and wellness limits stay visible wherever they change the meaning of an action.

**Key characteristics:**

- Spacious portal pages inside a compact, task-oriented sidebar shell.
- Flat white or deep-green surfaces separated by fine green-gray rules.
- Oversized, tightly tracked Manrope headings above restrained Avenir-style body text.
- One shared green brand voice with indigo and rose reserved for context.
- Explicit status, privacy, and demo language close to the relevant control.

## Colors

The palette is botanical and low-noise. Saturated color appears in actions, active context, progress, and state, while most of the interface stays on pale green paper and neutral surfaces.

### Primary

- **Nourish Leaf** (`#087f5b`): Primary actions, brand mark, progress, icons, selection, and Personal active states.
- **Deep Leaf** (`#07533f`): Hovered primary actions and readable text on Leaf Wash.
- **Leaf Wash** (`#d9f5e8`): Personal active navigation, ready states, and privacy notes.

### Secondary

- **Professional Indigo** (`#4d50a8`): Professional context dots, active navigation text, source types, and professional progress.
- **Indigo Wash** (`#ececff`): Professional active navigation, informational badges, avatars, and featured evidence cards.

### Tertiary

- **Client Rose** (`#b93e72`): Client context dots, active navigation, plan annotations, client progress, and chart bars.
- **Rose Wash** (`#ffe8f1`): Client active navigation and related tonal fills.
- **Attention Amber** (`#a45a0a`) with **Amber Wash** (`#fff0d6`): Follow-up and attention states.
- **Danger Red** (`#b42318`): Crisis and destructive messaging. Use it only when the state is genuinely urgent or harmful.

### Neutral

- **Paper** (`#f7faf8`): Page canvas and recessed controls in light mode.
- **Surface** (`#ffffff`): Sidebar, panels, cards, and message containers in light mode.
- **Strong Surface** (`#ecf5f0`): Quiet buttons, active rows, timeline marks, and low-contrast tracks.
- **Ink** (`#15221c`): Primary text and dark filled avatars.
- **Soft Ink** (`#53675d`): Descriptions, metadata, placeholders, and secondary labels.
- **Line** (`#d9e5df`) and **Strong Line** (`#b9cec3`): Component borders, dividers, tables, and dashed upload boundaries.
- Dark mode maps the same roles to `#07110d`, `#0d1a14`, `#14271e`, `#eff9f3`, `#a7bdb2`, `#243b31`, and `#3d5c4e`. It also raises accent lightness through the `dark-*` tokens in the frontmatter.

### Named rules

**The Context, Not Identity Rule.** Green is the product default. Indigo marks professional work and rose marks client-facing work. Never recolor a whole portal or imply that a person permanently belongs to one context.

**The Meaning Before Decoration Rule.** Amber and red belong to semantic states. Do not use them for visual variety.

## Typography

**Display Font:** Manrope Variable, self-hosted through `@fontsource-variable/manrope`, with Avenir Next and sans-serif fallbacks
**Body Font:** Avenir Next with Segoe UI and sans-serif fallbacks

**Character:** Manrope brings rounded, contemporary authority to major headings and the wordmark. The body stack stays familiar and compact for dense operational reading. Tight headline tracking and tabular numerals give dashboards a deliberate rhythm.

### Hierarchy

- **Display** (720, `clamp(3.2rem, 7vw, 6rem)`, `0.95`): Landing hero only. Balance the lines and keep the measure near 760px.
- **Headline** (720, `clamp(2.35rem, 4vw, 4.8rem)`, `0.98`): Portal page titles. Keep them outcome-led and below 780px wide.
- **Section headline** (700, `20px`, `1.25`): Panel titles, upload titles, and major local headings.
- **Title** (650 to 700, `13px` to `18px`): Task names, timeline titles, people, and card titles.
- **Body** (400, `16px`, `1.55`): Page descriptions and ordinary prose. Long plan copy stops near 65ch.
- **Label** (700, `11px` to `12px`, normal to `0.08em`): Field labels, metadata, status badges, and table headers. Uppercase is limited to table headings, source types, and document annotations.
- **Metrics** (760, `clamp(1.8rem, 4vw, 3.3rem)`): Counts and progress values. Use tabular numerals and `-0.04em` tracking.

### Named rules

**The Headline Earns Its Size Rule.** Reserve display scale and tight tracking for a page's main promise or current decision. Panel headings stay compact so metrics and tasks remain dominant.

## Layout

Portal pages use a sticky top navigation bar above a fluid content stage capped at 1440px. The 76px header row carries the context switcher, navigation rail, connection status, and account controls. Main content uses `42px clamp(22px, 4vw, 58px) 80px` padding. Overview pages split into a `1.4fr / 0.6fr` working column and rail with a 22px gap. Panels stack with 18px gaps.

The public site uses a 1200px maximum width with 40px total viewport inset, reduced to 28px on narrow screens. Its hero is a two-column composition above 1050px and becomes one column below it. The context rail moves from three columns to one at the same breakpoint.

Operational collections choose the structure that fits the data. Tables scroll horizontally, evidence cards use a 12-column board, the meal week becomes a horizontal strip, and messages use a 310px conversation list beside the thread. Avoid squeezing these patterns into narrow columns.

At 800px the header drops to 68px and content padding becomes `32px 18px 124px`, the extra bottom space clearing the floating navigation bar. Navigation leaves the header for that bar so every destination stays in thumb reach. Page headings and action areas stack. At 600px, metrics, forms, toolbars, settings, and support options move to one column. Controls keep a minimum height of 44px.

The spacing rhythm is based on 4px increments, with 8px, 12px, 16px, 20px, 24px, 32px, and 40px doing most of the work. Use 8px to 12px inside compact controls, 16px to 24px inside operational panels, and 32px or more between page-level regions.

Shared Tailwind tokens live in `src/app/globals.css`. Use `font-display` and `font-sans` for the two font families; `text-caption`, `text-detail`, and `text-copy-sm` for the recurring 11px, 13px, and 15px roles; and `tracking-title`, `tracking-heading`, or `tracking-display` for established heading tracking. Use `gap-stack` or `mt-stack` for the recurring 18px panel rhythm and `gap-layout` for the 22px primary/rail split. Prefer the standard Tailwind spacing scale for all other spacing.

## Elevation & Depth

The portal is flat by default. Borders and tonal fills separate most surfaces. Standard panels, tables, forms, and navigation do not cast shadows. Shadows appear on the expressive landing illustration, evidence cards, and plan documents where a distinct object sits above the canvas.

### Shadow vocabulary

- **Object lift** (`0 22px 60px rgba(20, 60, 43, 0.11)`; dark `0 24px 70px rgba(0, 0, 0, 0.32)`): Floating cards in the landing care map.
- **Document lift** (`0 10px 30px rgba(20, 60, 43, 0.08)`; dark `0 12px 34px rgba(0, 0, 0, 0.22)`): Evidence cards and plan documents.
- **Action lift** (`0 9px 24px rgba(8, 127, 91, 0.23)`): Primary buttons only.

### Named rules

**The Flat Operations Rule.** Working UI rests on borders and background contrast. Do not add shadows to every panel, table, field, or navigation item.

## Shapes

Nourish uses softly squared geometry. Panels and object cards use a 14px radius. Buttons and icon buttons use 12px, navigation rows and fields use 10px to 11px, and small checks use 5px. Status badges and progress tracks are pills. Message bubbles change one corner to 4px to show direction.

Borders are usually 1px solid Line. Strong Line marks table headers, section rails, and upload boundaries. The upload zone uses a 1.5px dashed border. Organic blobs belong to the landing illustration and brand seed; they are not a general container shape.

The brand seed uses a `7px 14px 7px 14px` radius and a slight negative rotation. Preserve this asymmetric leaf silhouette when reproducing the mark.

## Components

### Buttons

Buttons are compact, sturdy, and explicit.

- **Shape:** 12px radius, 44px minimum height, `10px 16px` padding, 720 weight.
- **Primary:** Nourish Leaf background, white text, and Action Lift shadow. Hover changes to Deep Leaf and moves up 1px.
- **Secondary:** Surface background, Ink text, and a Line border. Use for lower-priority routes and adjacent alternatives.
- **Quiet:** Strong Surface background with Ink text. Use inside cards when the action should not compete with the page action.
- **Danger:** A 12% Danger tint over Surface with Danger text.
- **Focus / disabled:** Every control receives the shared 3px leaf-tinted focus outline with 3px offset. Disabled buttons use 50% opacity and do not accept pointer events.

### Status badges

Badges are compact state labels, not decoration.

- **Style:** 26px minimum height, pill radius, `4px 9px` padding, 11px text at 780 weight.
- **Ready:** Leaf Wash with Deep Leaf text.
- **Attention:** Amber Wash with Attention Amber text.
- **Info:** Indigo Wash with Professional Indigo text.
- **Quiet:** Strong Surface with Soft Ink text.
- **State:** Write the state in words. Do not rely on hue alone.

### Cards / containers

Panels feel like paper records laid into an organized workspace.

- **Corner style:** 14px for panels, source cards, message workspaces, and support alerts. Plan documents remain square to read like documents.
- **Background:** Surface for ordinary panels. Strong Surface or a context wash may mark a selected or featured item.
- **Border:** Standard panels use a 1px Line border. `panel-flat` uses only top and bottom rules where a boxed card would add noise.
- **Internal padding:** 24px by default, reduced to `20px 16px` on phones. Source cards use 22px.
- **Shadow strategy:** Follow the Flat Operations Rule. Only distinct objects and documents receive lift.

### Inputs / fields

Fields are readable, touch-safe, and visibly part of the page.

- **Style:** Paper background, Ink text, 1px Line border, 11px radius, 46px minimum height, and `12px 13px` padding.
- **Focus:** The global focus-visible outline is 3px, leaf-tinted, and offset by 3px. Do not remove it.
- **Textarea:** 120px minimum height and vertical resize.
- **Rating controls:** Five equal buttons, each at least 48px high. Hover and `aria-pressed="true"` use Leaf border, Leaf Wash background, and Deep Leaf text.
- **Upload:** The full dashed upload zone is a label and input target. Keep file type and size guidance beside the control.
- **Feedback:** Put status copy in an `aria-live="polite"` region and say what was saved, submitted, or kept private.

### Navigation

The portal shell keeps context visible while the content changes.

- **Navigation bar:** From 800px up, a single sticky 76px row holds the context switcher, navigation rail, connection status, and account controls. The portal carries no wordmark; the brand appears on the public site and auth screens only. Navigation rows are 44px. Inactive links use Soft Ink; hover uses Strong Surface and Ink. The rail scrolls horizontally when destinations exceed the available width, with a fade on the trailing edge as the affordance.
- **Active state:** Personal uses Leaf Wash and Deep Leaf, Professional uses Indigo Wash and Indigo, and Client uses Rose Wash and Rose. Exactly one item is active: the longest route prefix wins, so a portal root never highlights alongside its own children.
- **Context switcher:** Paper inset control with a colored dot, context label, supporting detail, and chevron. The dot repeats the active context color. It is hidden below 1050px so the navigation rail keeps its room.
- **Header:** Sticky, translucent Paper with a 15px backdrop blur and a faint bottom rule.
- **Bottom bar:** Below 800px navigation moves to a floating pill fixed above the bottom edge, inset for the safe area. Destinations become 44px icon-only circles that keep their labels for assistive tech, and the active circle carries the context wash. The pill is a distinct object above the canvas, so it takes Object Lift. The header keeps the context switcher, connection status, and account controls.
- **Mobile:** Below 800px the connection status collapses to its signal dot. There is no drawer or scrim.

### Empty, loading, and support states

Empty states center one Lucide icon, a 25px title, a concise explanation no wider than 48ch, and an optional action. Route loading uses three leaf dots and honors reduced motion. Support alerts use a red-tinted border and surface, name the limitation plainly, and keep crisis guidance visible without depending on automated classification.

### Demo and connection status

When integrations are absent, say "Demo mode" and "Integration keys not required" in the sidebar. Use a labeled demo avatar rather than implying a real signed-in account. Saved interactions must describe their true scope, such as "saved in this demo session." Never present sample plans, metrics, evidence, or conversations as live customer data.

### Nutrition notebook

The Nutrition extension follows this document's existing visual authority. Compose the shared `Button`, `Input`, `Label`, and `Textarea` with Tailwind utilities and existing theme tokens. Keep the Manrope page heading, green selection states, fine rules, and flat tonal containers. Do not introduce a separate palette or token set.

Show the week as a semantic table with seven day rows and breakfast, lunch, and dinner columns. The table scrolls horizontally on small screens. At the `xl` breakpoint, a 280px rail sits beside the planner; below it, the rail stacks. Meal edits open inline below the table, with focus entering the editor and returning to its opening control on close.

Use text for meals and descriptions of protein, fat, carbohydrates, and fibre. Nutrition has no food photography, raster assets, macro charts, or calculated nutrient totals. Keep storage scope, unsaved changes, and save failures visible in words. Use `placeholder:text-ink-soft` for the weekly note and meal search fields. Print styles reveal the plan, grocery list, and notes while hiding editing controls. See `docs/nutrition.md` for behavior and persistence details.

## Do's and Don'ts

### Do:

- **Do** use Nourish Leaf for the shared brand and primary actions, then use indigo or rose only to clarify the current portal context.
- **Do** build operational hierarchy with 1px rules, tonal surfaces, 18px to 24px gaps, and compact labels.
- **Do** keep major headings in Manrope Variable and body copy in the Avenir Next / Segoe UI stack.
- **Do** pair every colored status with a direct text label and preserve the shared focus-visible outline.
- **Do** keep privacy, draft, approval, support, and demo constraints next to the content or control they qualify.
- **Do** preserve horizontal scrolling, stacked actions, and the 44px control floor on narrow screens.
- **Do** respect `prefers-reduced-motion`; short state transitions may remain, but motion cannot be required to understand a change.

### Don't:

- **Don't** flood a whole professional or client screen with its context accent. The canvas and panels remain neutral.
- **Don't** add shadows to routine panels, tables, fields, or navigation. Borders and tonal layering carry operational depth.
- **Don't** use amber or red as decorative accents, or communicate a state through color alone.
- **Don't** use display-scale type inside cards, tables, or forms.
- **Don't** turn the organic landing blobs into a general-purpose card language.
- **Don't** hide demo status, imply that a draft is published, or present sample metrics as real outcomes.
- **Don't** add diagnostic certainty, invented testimonials, prices, benchmarks, or clinical claims to future screens.

### Shared personal overview components

Personal overview cards and the reflection form compose the shadcn components in `src/components/ui`. Use `Card`, `Badge`, `Button`, `Label`, `Textarea`, and `ToggleGroup` for these controls. Keep layout in Tailwind utilities and global CSS limited to the theme, base styles, and shared motion rules.

Charts use `ChartContainer` and `ChartConfig` with Recharts. The chart wrapper comes from the [shadcn Base UI chart registry](https://ui.shadcn.com/r/styles/base-nova/chart.json), with the local `cn` import, data-attribute dark theme, React-rendered style content, and stable payload keys. Colors resolve through Nourish theme variables. Linked overview charts disable their own keyboard focus and expose equivalent text data so the card remains a single navigation target. Chart animation is disabled.
