import type { Metadata } from "next";
import { Patrick_Hand } from "next/font/google";
import { portfolioProfile } from "@/data/profile";
import "./globals.css";

const patrickHand = Patrick_Hand({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-card",
  display: "swap",
});

export const metadata: Metadata = {
  title: `${portfolioProfile.name} — ${portfolioProfile.role}`,
  description: `Portfolio profile card for ${portfolioProfile.name} (${portfolioProfile.role}).`,
};

const DIRECTION_CONTRACT_COMMENT = `<!--
THESIS: A full-viewport tactile calling card held in hand (background.svg) with left-side illustration (dp.svg), refusing generic SaaS/developer hero split headers.
OWN-WORLD: Warm speckled parchment (#E9DBC4), cream card stock (#F3EBDF), espresso ink (#1C100B / #23120D), warm gold script (#E7C53A), rounded Zen Maru Gothic lettering.
STORY: Visitors immediately meet the illustrator's physical calling card, inspect the artwork on the left, copy email or open socials/website in one click.
FIRST VIEWPORT: Bottom-left anchored 320:197 hand-and-card stage on desktop (responsive stacked card on mobile) with dp.svg left and contact/signature stack right.
FORM: Pinned reference calling-card portfolio hero; Finish: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance.
-->`;

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem("avefold-theme");if(t==="light"||t==="dark"){document.documentElement.dataset.theme=t;}}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="light" suppressHydrationWarning className={patrickHand.variable}>
      <body className="min-h-screen antialiased">
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <template
          id="direction-contract"
          dangerouslySetInnerHTML={{ __html: DIRECTION_CONTRACT_COMMENT }}
        />
        {children}
      </body>
    </html>
  );
}
