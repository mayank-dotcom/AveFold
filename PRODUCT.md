# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Next.js (App Router, TypeScript, Tailwind CSS) — explicitly requested by the user ("the project is supposed be a next js project").

## Users

Visitors, prospective clients, and collaborators landing on an illustrator/artist's portfolio profile page to learn who the creator is, see their aesthetic voice immediately, and reach out or follow their work.

## Product Purpose

Deliver the hero section of a portfolio profile page modeled on a physical illustrated business card held in hand, combining the provided SVG artwork with crisp, interactive contact and portfolio links.

## Positioning

Instead of a generic SaaS/developer hero header, the opening viewport IS the artist's tactile illustrated calling card—combining the hand-held card artwork (`background.svg`), the left-side illustration (`dp.svg`), a handwritten signature motif, and direct interactive contact affordances.

## Operating Context

Portfolio profile hero viewed on desktop and mobile browsers, backed by an editable configuration file so the owner can update name, role, email, social handles, badge/CTA text, and website URL without touching layout code.

## Capabilities and Constraints

- Must be a Next.js project in `d:\assignments\AveFold`.
- Uses `background.svg` as the card background and `dp.svg` on the left side of the card.
- Right side of the card reproduces the elements from the reference image: role (`illustrator / artist`), display name (`ham`), interactive dark pill badge/CTA, email (`8686p0go@gmail.com`) with copy/mailto support, Twitter/X (`86ing`) and Instagram (`ham.mk`) links, handwritten yellow `ham.` signature, and website URL (`https://townc19arette7.wixsite.com/ottek`).
- All profile details live in a single editable config file.
- Includes subtle, tasteful interactive card motion and link states while preserving faithful visual composition.

## Brand Commitments

- **Confirmed assets:** `background.svg` (320×197 hand holding blank card on `#E9DBC4` speckled paper background) and `dp.svg` (1376×768 illustration).
- **Reference layout:** `media_1797675867293_79cf01c7.jpg` (warm cream paper `#F3EBDF`/`#E9DBC4`, espresso-black ink `#1C100B`/`#23120D`, warm gold signature `#E6C332`, hand-drawn comic linework).

## Evidence on Hand

- `background.svg`: existing workspace asset (hand holding card).
- `dp.svg`: existing workspace asset (left-side illustration).
- Reference image (`media_1797675867293_79cf01c7.jpg`): defines typography hierarchy, placement of role/name/pill/email/socials/signature/URL on the right half of the card.
- No other portfolio sections or case studies exist yet (hero section scope).

## Product Principles

1. **The card is the hero:** Let the illustrated calling card fill and anchor the viewport rather than trapping it inside unnecessary chrome.
2. **Tactile fidelity meets web utility:** Preserve the warm paper, ink, and hand-drawn charm while making every contact point (email copy, social links, CTA pill, website link) genuinely functional.
3. **Zero-friction editing:** Keep every text string, handle, and link in one clean TypeScript config file.
4. **Responsive clarity:** Keep card proportions legible on desktop and adaptable on narrow mobile viewports without clipping text or artwork.
