---
name: Nourish public landing
description: Botanical introduction to three equally weighted wellness and care contexts.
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
typography:
  display:
    fontFamily: '"Manrope Variable", "Avenir Next", sans-serif'
    fontSize: "clamp(2.7rem, 6.3vw, 5.4rem)"
    fontWeight: 600
    lineHeight: 1.06
    letterSpacing: "-0.04em"
  body:
    fontFamily: '"Avenir Next", "Segoe UI", sans-serif'
    fontSize: "1rem"
    lineHeight: 1.55
rounded:
  lg: "12px"
  xl: "14px"
spacing:
  section: "64px"
  section-large: "96px"
components:
  button-primary:
    backgroundColor: "{colors.leaf}"
    textColor: "{colors.surface}"
    rounded: "{rounded.lg}"
    padding: "10px 16px"
  button-primary-hover:
    backgroundColor: "{colors.leaf-deep}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "10px 16px"
  preview-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.xl}"
---

# Nourish public landing design

## Overview

This document describes the built public landing page at `src/app/(public)/page.tsx`. Its botanical landscape introduces one product with three equal entry points. The user supplied the hero and retained the global palette and shadcn controls. Manrope headings, flat panels, and a tabbed product guide carry that direction through the page.

Scope is the public landing page. [design-system.md](design-system.md) remains the authority for existing portals, their context accents, and application layouts. Shared token definitions remain in `src/app/globals.css`; this frontmatter records the landing's light palette. The dark theme uses that stylesheet's existing overrides.

## Colors

Leaf green marks actions, icons, and heading emphasis. Paper is the page ground; surface and surface-strong separate previews and the tools section. Ink carries headings and body text; ink-soft supports explanatory copy. Line and line-strong divide rows and portal choices.

All three landing choices use the same green treatment. Indigo and rose remain portal context colors under the existing design system. Theme switching uses `data-theme="dark"`, and the landing reads the same semantic tokens in both themes.

## Typography

Manrope is the display face. Body copy uses Avenir Next with Segoe UI and sans-serif fallbacks. The hero uses the display token above; section headings start at 30px and grow to 36px or 48px according to their hierarchy. Tight heading tracking contrasts with comfortably spaced body copy. Explanatory paragraphs use constrained widths, typically 44 to 52 characters.

## Layout

The content shell caps at 1200px. It leaves 14px margins on narrow screens and 20px from the 601px breakpoint. The hero extends beyond the shell, with 8px outer margins growing to 20px. Its minimum height grows from 540px to 610px.

Personal, Professional, and Client form three equal columns from 1051px. Each column has the same padding, icon scale, heading treatment, and CTA weight. Flexible description space aligns the CTAs despite different line counts. On smaller screens the choices stack with horizontal separators.

The tools section pairs text with a preview at 1051px and stacks below that. Tabs retain all three choices on mobile. Header section links appear from 801px; sign-in and the theme control remain available on narrow screens. Section spacing ranges from 64px to 96px.

## Elevation & Depth

Tonal backgrounds and thin borders carry most separation. Preview cards have no shadow, and the landing's primary CTAs explicitly remove the shared action shadow. The selected shadcn tab retains its small shadow. The hero's paper overlay is 65% in light mode and 85% in dark mode, keeping the landscape subordinate to readable text.

## Shapes

Buttons use the lg radius and preview cards and the hero use xl. Portal choices share a continuous ruled grid. Badges and workflow number markers are circular or pill-shaped. Lucide line icons keep controls and illustrations consistent.

## Components

Reuse `Button`, `Card`, `Badge`, and `Tabs` from the existing shadcn-based UI layer. The header also reuses `BrandMark` and `ThemeToggle`. The hero and closing CTA point to `#spaces`; the three choices keep `/personal`, `/pro/demo`, and `/client/demo`.

The tools guide starts on Personal and exposes Professional and Client through accessible tabs. Every preview says it is illustrative. Navigation, numbered workflow rows, and privacy statements use semantic HTML. Preserve the skip link, visible focus treatment, and reduced-motion behavior.

The decorative hero uses `public/images/nourish-hero.png`, rendered through Next.js Image with an empty alt attribute. Its provenance is recorded in `public/images/README.md`.

## Do's and Don'ts

- Do keep all three portal choices equal in width, styling, and CTA prominence.
- Do retain the supplied botanical image, shared semantic colors, and existing UI components.
- Do keep focus visible and respect reduced-motion preferences.
- Don't transfer the landing's hero composition to portal layouts.
- Don't invent customer outcomes, testimonials, or live data for illustrative previews.

### Automatic feature tour

The feature tabs cycle Personal, Professional, and Client every seven seconds while visible and the browser tab is active. Content fades out for 250 ms, switches, then fades in for 250 ms. There is no pause button. Keyboard focus temporarily suspends rotation; leaving the tour resumes it. Manual selection remains available. Reduced-motion preference disables automatic rotation and the fade.

### Hero video

The user-supplied video in public/videos/nourish-hero.mp4 replaces the static hero background. Playback is muted, inline, and looping, and pauses when offscreen or the browser tab is hidden. There is no image or poster fallback. The theme background is visible while loading and for reduced-motion users. Existing theme overlays maintain text contrast.



