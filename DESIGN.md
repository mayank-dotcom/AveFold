---
name: ham Portfolio Calling Card
description: Tactile illustrated business-card portfolio hero built with Next.js, background.svg, and dp.svg.
colors:
  ground-parchment: "#e9dbc4"
  card-cream: "#f3ebdf"
  ink-primary: "#1c100b"
  ink-secondary: "#4b362a"
  ink-pill: "#23120d"
  ink-pill-hover: "#321b14"
  accent-gold: "#e7c53a"
  skin-shadow: "#c69073"
  grain-stone: "#918470"
typography:
  display:
    fontFamily: "Zen Maru Gothic, ui-rounded, system-ui, sans-serif"
    fontSize: "clamp(2.75rem, 7.6cqw, 4.5rem)"
    fontWeight: 900
    lineHeight: 0.94
    letterSpacing: "-0.03em"
  body:
    fontFamily: "Zen Maru Gothic, ui-rounded, system-ui, sans-serif"
    fontSize: "clamp(0.875rem, 2.3cqw, 1.375rem)"
    fontWeight: 500
    lineHeight: 1.35
    letterSpacing: "-0.01em"
  signature:
    fontFamily: "Caveat, cursive"
    fontWeight: 700
    lineHeight: 1
rounded:
  card: "4px"
  pill: "9999px"
components:
  pill-cta:
    backgroundColor: "{colors.ink-pill}"
    textColor: "{colors.card-cream}"
    rounded: "{rounded.pill}"
  pill-cta-hover:
    backgroundColor: "{colors.ink-pill-hover}"
---

## Overview

The portfolio hero is an interactive physical calling card held in hand, honoring the illustrated aesthetic of `background.svg` (hand holding a cream card on warm speckled parchment), `dp.svg` (left-side line-art illustration), and the user's reference business card. All editable text, handles, email, and links live in `src/data/profile.ts`.

## Colors

- **Ground & Paper Stock**: `#e9dbc4` (`--ground-parchment`) with subtle dual-dot `.paper-grain` texture, paired with `#f3ebdf` (`--card-cream`) card stock.
- **Espresso Ink**: `#1c100b` (`--ink-primary`) for headlines, body copy, borders, and icons; `#4b362a` (`--ink-secondary`) for secondary hover/icon states.
- **Interactive Pill**: `#23120d` (`--ink-pill`) shifting to `#321b14` on hover with `#f3ebdf` label text and `#e7c53a` dot/arrow accent.
- **Signature Gold**: `#e7c53a` (`--accent-gold`) used for the handwritten signature flourish and text selection highlight.

## Typography

- **Primary Face**: `Zen Maru Gothic` (`400`, `500`, `700`, `900`) loaded via `next/font/google` (`--font-card`) for rounded geometric illustrator card lettering.
- **Signature Fallback**: `Caveat` (`600`, `700`) loaded via `next/font/google` (`--font-signature`) when `signatureText` in `src/data/profile.ts` is customized away from `"ham."`.
- **Fluid Desktop Scaling**: Desktop card typography uses CSS container query units (`cqw`) inside `.card-stage` (`container-type: inline-size`) so every line scales proportionally inside the `background.svg` card bounds.

## Layout

- **Desktop / Tablet (`md:` and up)**: Full-viewport `100svh` parchment stage anchoring the `320:197` `background.svg` scene at the bottom-left so the wrist always connects to the viewport edge. Inside the widened `29.4%..96.3%` × `20.8%..81.2%` card region, `dp.svg` occupies the left side (`9.2%..50.4%`, clipped on the left via `overflow-hidden` without shifting the artwork left) and the bio, technical skills (`next.js`, `mongodb`, `langchain`, `electron.js`), and email stack occupies the right side (`55.5%..96%`).
- **Mobile (`< 768px`)**: Stacked physical calling card (`max-w-[380px]`, `#f3ebdf` background, `2.5px` `#1c100b` border) displaying `dp.svg` above the readable contact and signature stack, with `background.svg` subtly layered behind at the bottom-left.

## Elevation & Depth

- Desktop relies on the hand-drawn shadow paths inside `background.svg` plus subtle pointer-driven 3D parallax (`±2.2deg` / `±2.6deg`, disabled under `prefers-reduced-motion: reduce`).
- Mobile card uses `0 14px 34px rgba(28, 16, 11, 0.14)` soft warm shadow; the pill CTA uses `0 3px 10px rgba(28, 16, 11, 0.16)`.

## Shapes

- Sharp comic-card corners (`4px` on mobile card frame) paired with a full-pill (`9999px`) dark interactive CTA badge.
- `dp.svg` uses `mix-blend-multiply brightness-[1.04] contrast-[1.07]` so scanned/vectorized paper white blends invisibly into the cream card stock.

## Components

- `PortfolioHero` (`src/components/PortfolioHero.tsx`): Renders the desktop 3D-parallax card stage and mobile card layout, sharing `CardDetails`, `GoldSignature`, and icon glyphs without duplicating copy/clipboard logic.
- `AnimatedCharacter` (`src/components/AnimatedCharacter.tsx`): Layered SVG cutout rig over `/dp.svg` animating both hands typing out-of-phase from their wrist cuffs, subtle focused head movement, natural eye blinks inside the glasses, hand-drawn keystroke ticks, and a feathered warm screen glow (paused under `prefers-reduced-motion: reduce`).
- `portfolioProfile` (`src/data/profile.ts`): Single data source for role, name, pill CTA labels, email, social handles/URLs, signature text, website URL, and artwork paths.

## Do's and Don'ts

- **Do** keep `dp.svg` clear of the thumb (`left >= 8%`) on desktop and blended with `mix-blend-multiply`.
- **Do** edit profile content in `src/data/profile.ts` rather than hardcoding text in components.
- **Don't** detach the desktop `background.svg` wrist from the bottom-left viewport edges.
- **Don't** animate `<img>` elements directly on hover; keep subtle parallax on the stage container and tactile feedback on interactive controls.
