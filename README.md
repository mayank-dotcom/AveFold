<div align="center">

![Ave Fold interactive portfolio card cover](docs/cover.svg)

# Interactive Portfolio Card

**A portfolio experience built for the Ave Fold assignment.**

[![Next.js](https://img.shields.io/badge/Next.js-16-black?style=flat-square&logo=nextdotjs)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-20232a?style=flat-square&logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)

</div>

## Overview

This project presents a personal portfolio as an illustrated, physical calling card. Visitors can explore the profile, technical skills, and contact links through a responsive interface with light and dark themes.

On desktop, scrolling down flips the card to reveal contact details. Scrolling up reverses the animation. On phones, both sides are presented in one vertically scrollable card for comfortable reading.

## Features

- Illustrated calling card with an animated character and tactile paper styling
- Scroll-triggered card flip on desktop and a stacked card on mobile
- Light mode by default, with a dark mode option and the visitor’s preference saved locally
- Profile, biography, and technical skill badges
- Clickable phone, email, LinkedIn, X, and portfolio links
- Reduced-motion support for the desktop flip
- Centralized profile content for easy customization

## Tech stack

| Technology | Purpose |
| --- | --- |
| Next.js 16 | App Router and application framework |
| React 19 | Interactive components and state |
| TypeScript | Typed profile data and components |
| Tailwind CSS | Responsive styling and layout |
| GSAP | Character animation |
| SVG and WebP | Illustrated artwork and flip frames |

## Getting started

Use Node.js **20.9 or newer** and npm.

```bash
git clone https://github.com/mayank-dotcom/AveFold.git
cd AveFold
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Production build

```bash
npm run build
npm run start
```

### Type checking

```bash
npx tsc --noEmit
```

## Project structure

```text
src/
  app/                 App Router pages, layout, and global styles
  components/
    PortfolioHero.tsx  Responsive card, themes, and flip interaction
    AnimatedCharacter.tsx
                       Character illustration animation
    SkillBadgeIcon.tsx Skill badge graphics
  data/
    profile.ts         Editable profile and contact information
public/
  baked/               Pre-rendered animation assets
  skills/              Skill artwork
scripts/               Artwork processing utilities
docs/                  README cover artwork
```

## Customize the card

Edit `src/data/profile.ts` to update the name, role, biography, skills, contact links, and artwork paths. Theme colors and shared styles live in `src/app/globals.css`.

## Assignment details

| | |
| --- | --- |
| **Company** | Ave Fold |
| **Project** | Interactive Portfolio Card |
| **Prepared by** | Mayank Mishra |
