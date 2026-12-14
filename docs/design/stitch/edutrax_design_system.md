---
name: "EduTrax Wayfinding & Audit System"
description: "Institutional accessibility audit and campus wayfinding design system for Universitas Mulia Balikpapan, pairing warm off-white surfaces and deep navy authority with WCAG AA compliance and a black/white/yellow high-contrast mode."
---

## Overview

EduTrax brings the clarity of **campus wayfinding signage** together with the calm precision of **institutional accessibility reports**. Built for Universitas Mulia Balikpapan, the interface prioritizes immediate legibility, unambiguous status communication, and effortless navigation across public transparency pages, building audits, and administrative workflows.

- **Brand Personality:** Authoritative, transparent, calm, and civic-minded.
- **Target Audience:** Students, visitors with disabilities, campus facility auditors, and university administrators.
- **Design Style:** Crisp institutional modernism—warm sand ground, deep forest-pine structural anchors, soft sage-mint and ochre wayfinding accents, generous whitespace, subtle hairline borders instead of heavy drop shadows, and bold geometric headings paired with highly legible humanist body copy.

## Colors

The palette uses **Deep Forest Pine** (`#0F2922` / `#14362D`) as the institutional brand color on a **Warm Sand** (`#F6F4EE`) ground, accented with **Soft Sage Mint** (`#6EE7B7`) and **Warm Ochre** (`#B45309`).

- **Normal Mode (`light`):** Warm sand-like surfaces (`#F6F4EE`, `#FFFFFF`, `#EFECE3`) minimize glare while deep forest-pine headers, badges, and primary actions provide calm, unmistakable wayfinding hierarchy.
- **High-Contrast Mode (`dark`):** Activated via the header High Contrast toggle, switching surfaces to pure black (`#000000`), primary text to crisp white (`#FFFFFF`), and interactive accents and focus rings to high-visibility yellow (`#FFE600`).
- **Compliance Statuses:** Status badges always pair an icon with text—never color alone. Green (`#15803D`) denotes Compliant, Amber (`#B45309`) denotes Partial, Red (`#B91C1C`) denotes Non-compliant, and Neutral Gray (`#52525B`) denotes Not yet audited.

```yaml
colors:
  amber-accent: "#B45309"
  amber-tint: "#FEF3C7"
  soft-teal: "#6EE7B7"
  soft-teal-tint: "#D1FAE5"
  navy-tint: "#E6F0EC"
  teal-wayfinding: "#1B5E3F"
  teal-tint: "#DCFCE7"
  indigo-wayfinding: "#334155"
  indigo-tint: "#E2E8F0"
  status-compliant: "#15803D"
  status-compliant-bg: "#DCFCE7"
  status-compliant-text: "#14532D"
  status-partial: "#B45309"
  status-partial-bg: "#FEF3C7"
  status-partial-text: "#78350F"
  status-noncompliant: "#B91C1C"
  status-noncompliant-bg: "#FEE2E2"
  status-noncompliant-text: "#7F1D1D"
  status-unaudited: "#52525B"
  status-unaudited-bg: "#F4F4F5"
  status-unaudited-text: "#27272A"
  light:
    primary: "#0F2922"
    on-primary: "#FFFFFF"
    primary-container: "#14362D"
    on-primary-container: "#FFFFFF"
    secondary: "#92400E"
    on-secondary: "#FFFFFF"
    secondary-container: "#FEF3C7"
    on-secondary-container: "#78350F"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#F6F4EE"
    on-background: "#1A211E"
    surface: "#F6F4EE"
    surface-dim: "#DCD9D0"
    surface-bright: "#FFFFFF"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#EFECE3"
    surface-container: "#E8E4DA"
    surface-container-high: "#E1DDD2"
    surface-container-highest: "#DAD5C9"
    on-surface: "#1A211E"
    surface-variant: "#DCE5E0"
    on-surface-variant: "#3E4C46"
    outline: "#64736D"
    outline-variant: "#C5D5CE"
  dark:
    primary: "#FFE600"
    on-primary: "#000000"
    primary-container: "#FFE600"
    on-primary-container: "#000000"
    secondary: "#FFE600"
    on-secondary: "#000000"
    secondary-container: "#1A1A1A"
    on-secondary-container: "#FFE600"
    error: "#FF897D"
    on-error: "#000000"
    error-container: "#410002"
    on-error-container: "#FFDAD6"
    background: "#000000"
    on-background: "#FFFFFF"
    surface: "#000000"
    surface-dim: "#000000"
    surface-bright: "#1A1A1A"
    surface-container-lowest: "#000000"
    surface-container-low: "#0A0A0A"
    surface-container: "#141414"
    surface-container-high: "#1F1F1F"
    surface-container-highest: "#2B2B2B"
    on-surface: "#FFFFFF"
    surface-variant: "#1F1F1F"
    on-surface-variant: "#FFE600"
    outline: "#FFFFFF"
    outline-variant: "#FFE600"
```

## Typography

**Red Hat Display** provides bold, geometric clarity for campus signage headings and building letter codes. **Commissioner** serves all body copy, labels, and tables with open counters and high legibility. **Reddit Mono** is used for audit scores, building codes, weights, and timestamps with tabular numerals.

```yaml
typography:
  display-lg:
    fontFamily: "Red Hat Display"
    fontSize: 44px
    fontWeight: 800
    lineHeight: 50px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Red Hat Display"
    fontSize: 32px
    fontWeight: 800
    lineHeight: 38px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Red Hat Display"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.25px
  headline-lg-mobile:
    fontFamily: "Red Hat Display"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 30px
    letterSpacing: 0px
  headline-md:
    fontFamily: "Red Hat Display"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 30px
    letterSpacing: 0px
  title-lg:
    fontFamily: "Red Hat Display"
    fontSize: 20px
    fontWeight: 700
    lineHeight: 26px
    letterSpacing: 0px
  title-md:
    fontFamily: "Commissioner"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Commissioner"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Commissioner"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 21px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Commissioner"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Commissioner"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
  mono-lg:
    fontFamily: "Reddit Mono"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 32px
    letterSpacing: -0.5px
  mono-md:
    fontFamily: "Reddit Mono"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
```

## Layout & Spacing

The layout uses a **Fixed-Max-Width Grid** (`max-w-7xl`, 1280px) on desktop and a **Fluid Grid** on mobile. A strict 4px/8px spacing scale governs padding, gutters, and section rhythm. All interactive targets maintain a minimum 44px height/width for touch and motor accessibility.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  page-margin: 24px
```

## Elevation & Depth

Hierarchy is established through **tonal layering** and **crisp 1px hairline borders** (`outline-variant`), avoiding heavy drop shadows. In high-contrast mode, borders sharpen to high-visibility white or yellow outlines so every interactive region remains distinct.

## Shapes

All cards, buttons, badges, and form controls use clean, approachable **rounded-lg** (`8px`) corners by default, with `rounded-md` (`12px`) for major containers and `rounded-full` for status pills.

```yaml
rounded:
  sm: 4px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  full: 9999px
```

## Motion & Micro-interaction

Transitions are crisp and immediate, respecting `prefers-reduced-motion`. Interactive controls respond within `100ms`, while panels and drawers decelerate smoothly over `200ms`.

```yaml
motion:
  state-change:
    duration: 100ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

- **Tone of Voice:** Clear, factual, civic, and respectful. Avoid marketing hype; state accessibility facts plainly (e.g., "No elevator, vertical access by stairs only").
- **Capitalisation:** Sentence case for headings, labels, and buttons; uppercase reserved for short building letter codes (`FIKOM`, `FEB`, `CH`, `FT`).
- **Action Labels:** Verb-first action labels (`Report a barrier`, `Publish audit`, `Validate report`).
- **Bilingual Support:** Every primary interface supports instant `ID | EN` language switching in the header.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
