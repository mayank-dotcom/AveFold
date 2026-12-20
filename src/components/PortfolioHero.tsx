"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import NextImage from "next/image";
import AnimatedCharacter from "@/components/AnimatedCharacter";
import SkillBadgeIcon from "@/components/SkillBadgeIcon";
import type { PortfolioProfile, SocialBubbleItem } from "@/data/profile";

type ThemeMode = "light" | "dark";

const FLIP_FRAME_COUNT = 63;
const FLIP_WIDTH = 1152;
const FLIP_HEIGHT = 648;

type DrawableFlipFrame = ImageBitmap | HTMLImageElement;

const BAKED_FLIP_URLS: Record<ThemeMode, string[]> = {
  light: Array.from({ length: FLIP_FRAME_COUNT }, (_, i) => {
    const num = String(i + 1).padStart(6, "0");
    return `/baked/flip_the_card_${num}.webp?v=5`;
  }),
  dark: Array.from({ length: FLIP_FRAME_COUNT }, (_, i) => {
    const num = String(i + 1).padStart(6, "0");
    return `/baked/dark/clean/flip_the_card_${num}.webp?v=1`;
  }),
};

const FALLBACK_FLIP_SVG_URLS: string[] = Array.from(
  { length: FLIP_FRAME_COUNT },
  (_, i) => {
    const num = String(i + 1).padStart(6, "0");
    return `/flip_the_card_${num}.svg`;
  }
);

// Progressive stride order (0, 8, 16..62 -> 4, 12.. -> 2, 6.. -> odd frames)
// so the full scroll range is playable almost immediately
const FLIP_LOAD_ORDER: number[] = (() => {
  const seen = new Set<number>();
  const order: number[] = [];
  const push = (idx: number) => {
    if (idx >= 0 && idx < FLIP_FRAME_COUNT && !seen.has(idx)) {
      seen.add(idx);
      order.push(idx);
    }
  };
  push(0);
  push(FLIP_FRAME_COUNT - 1);
  for (const stride of [8, 4, 2, 1]) {
    for (let i = 0; i < FLIP_FRAME_COUNT; i += stride) {
      push(i);
    }
  }
  return order;
})();

const cachedFlipFramesPromiseByTheme: Record<
  ThemeMode,
  Promise<(DrawableFlipFrame | undefined)[]> | null
> = {
  light: null,
  dark: null,
};

const cachedFlipFramesByTheme: Record<
  ThemeMode,
  (DrawableFlipFrame | undefined)[]
> = {
  light: new Array(FLIP_FRAME_COUNT),
  dark: new Array(FLIP_FRAME_COUNT),
};

const flipFrameSubscribersByTheme: Record<
  ThemeMode,
  Set<(index: number) => void>
> = {
  light: new Set(),
  dark: new Set(),
};

async function decodeFlipWebp(url: string): Promise<DrawableFlipFrame> {
  const res = await fetch(url, { cache: "force-cache" });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  const blob = await res.blob();
  if (typeof createImageBitmap === "function") {
    return await createImageBitmap(blob);
  }
  return await loadFallbackFlipSvg(url);
}

function loadFallbackFlipSvg(url: string): Promise<DrawableFlipFrame> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = async () => {
      try {
        const off = document.createElement("canvas");
        off.width = FLIP_WIDTH;
        off.height = FLIP_HEIGHT;
        const ctx = off.getContext("2d");
        if (ctx && typeof createImageBitmap === "function") {
          ctx.drawImage(img, 0, 0, FLIP_WIDTH, FLIP_HEIGHT);
          img.src = "";
          const bmp = await createImageBitmap(off);
          resolve(bmp);
          return;
        }
      } catch {
        // Ignore and use HTMLImageElement fallback
      }
      resolve(img);
    };
    img.onerror = () => reject(new Error(`Failed to load ${url}`));
    img.src = url;
  });
}

const warmScheduledForTheme: Record<ThemeMode, boolean> = {
  light: false,
  dark: false,
};

function preloadFlipTheme(theme: ThemeMode): Promise<(DrawableFlipFrame | undefined)[]> {
  if (cachedFlipFramesPromiseByTheme[theme]) {
    return cachedFlipFramesPromiseByTheme[theme]!;
  }

  const subscribers = flipFrameSubscribersByTheme[theme];
  const frames = cachedFlipFramesByTheme[theme];
  const urls = BAKED_FLIP_URLS[theme];

  cachedFlipFramesPromiseByTheme[theme] = (async () => {
    const batchSize = 8;

    for (let start = 0; start < FLIP_LOAD_ORDER.length; start += batchSize) {
      const end = Math.min(start + batchSize, FLIP_LOAD_ORDER.length);
      const batch: Promise<void>[] = [];

      for (let k = start; k < end; k++) {
        const frameIdx = FLIP_LOAD_ORDER[k];
        batch.push(
          decodeFlipWebp(urls[frameIdx])
            .catch(() => loadFallbackFlipSvg(FALLBACK_FLIP_SVG_URLS[frameIdx]))
            .then((frame) => {
              frames[frameIdx] = frame;
              subscribers.forEach((fn) => fn(frameIdx));
            })
            .catch(() => {
              // Skip failed frame without stalling the sequence
            })
        );
      }

      await Promise.all(batch);
    }

    // Warm the opposite theme in the background so Dark <-> Light switching is instant even while flipped
    const oppositeTheme: ThemeMode = theme === "dark" ? "light" : "dark";
    if (!warmScheduledForTheme[oppositeTheme] && !cachedFlipFramesPromiseByTheme[oppositeTheme]) {
      warmScheduledForTheme[oppositeTheme] = true;
      const startWarm = () => {
        void preloadFlipTheme(oppositeTheme);
      };
      if (typeof window !== "undefined" && "requestIdleCallback" in window) {
        (
          window as Window & {
            requestIdleCallback: (cb: () => void, opts?: { timeout: number }) => number;
          }
        ).requestIdleCallback(startWarm, { timeout: 600 });
      } else {
        setTimeout(startWarm, 120);
      }
    }

    return frames;
  })();

  return cachedFlipFramesPromiseByTheme[theme]!;
}

function subscribeFlipFrames(
  theme: ThemeMode,
  onFrameLoaded: (index: number) => void
): () => void {
  const subscribers = flipFrameSubscribersByTheme[theme];
  subscribers.add(onFrameLoaded);
  void preloadFlipTheme(theme);

  return () => {
    subscribers.delete(onFrameLoaded);
  };
}

interface PortfolioHeroProps {
  profile: PortfolioProfile;
}

interface CardContentProps {
  profile: PortfolioProfile;
  variant: "desktop" | "mobile";
}

function CardDetails({
  profile,
  variant,
}: CardContentProps) {
  const isDesktop = variant === "desktop";

  return (
    <div
      className={
        isDesktop
          ? "flex h-full flex-col justify-start text-[var(--ink-primary)]"
          : "flex flex-col text-[var(--ink-primary)]"
      }
    >
      <div>
        <p
          className={
            isDesktop
              ? "text-[2.4cqw] font-medium leading-tight tracking-[0.03em] text-[var(--ink-primary)]"
              : "text-base font-medium leading-tight tracking-[0.03em] text-[var(--ink-primary)]"
          }
        >
          {profile.role}
        </p>

        <h1
          className={
            isDesktop
              ? "mt-[0.1cqw] whitespace-nowrap text-[5.4cqw] font-black leading-[0.98] tracking-[0.015em] text-[var(--ink-primary)]"
              : "mt-1 text-[40px] font-black leading-[0.98] tracking-[0.015em] text-[var(--ink-primary)]"
          }
        >
          {profile.name}
        </h1>

        <p
          className={
            isDesktop
              ? "mt-[0.5cqw] text-[2.55cqw] font-medium leading-tight tracking-[0.03em] text-[var(--ink-primary)]"
              : "mt-1.5 text-lg font-medium leading-tight tracking-[0.03em] text-[var(--ink-primary)]"
          }
        >
          {profile.subtitle}
        </p>

        <div className={isDesktop ? "mt-[2.8cqw]" : "mt-6"}>
          <h2
            className={
              isDesktop
                ? "text-[2.8cqw] font-extrabold leading-tight tracking-[0.06em] text-[var(--ink-primary)] [text-shadow:0.45px_0_0_currentColor]"
                : "text-xl font-extrabold leading-tight tracking-[0.06em] text-[var(--ink-primary)] [text-shadow:0.45px_0_0_currentColor]"
            }
          >
            {profile.aboutTitle}
          </h2>
          <p
            className={
              isDesktop
                ? "mt-[0.35cqw] max-w-[39.5cqw] text-[1.62cqw] font-medium leading-[1.28] tracking-[0.025em] text-[var(--ink-primary)]"
                : "mt-1 max-w-[310px] text-[14.5px] font-medium leading-[1.42] tracking-[0.025em] text-[var(--ink-primary)]"
            }
          >
            {profile.bio}
          </p>
        </div>

        <div className={isDesktop ? "mt-[1cqw]" : "mt-4"}>
          <h2
            className={
              isDesktop
                ? "relative inline-block pb-[0.35cqw] text-[2.75cqw] font-extrabold leading-tight tracking-[0.06em] text-[var(--ink-primary)] [text-shadow:0.45px_0_0_currentColor]"
                : "relative inline-block pb-1 text-xl font-extrabold leading-tight tracking-[0.06em] text-[var(--ink-primary)] [text-shadow:0.45px_0_0_currentColor]"
            }
          >
            <span className="relative z-10">{profile.skillsTitle}</span>
            <svg
              viewBox="0 0 180 14"
              preserveAspectRatio="none"
              aria-hidden="true"
              className={
                isDesktop
                  ? "pointer-events-none absolute -bottom-[0.05cqw] -left-[0.4cqw] h-[0.8cqw] w-[calc(100%+1.2cqw)]"
                  : "pointer-events-none absolute bottom-0 -left-1 h-2 w-[calc(100%+10px)]"
              }
            >
              <path
                d="M3 10.5 Q88 6.5 177 5.5"
                fill="none"
                stroke="#E7C53A"
                strokeWidth="5.5"
                strokeLinecap="round"
                opacity="0.72"
              />
            </svg>
          </h2>

          <ul
            className={
              isDesktop
                ? "-ml-[0.5cqw] mt-[0.6cqw] grid max-w-[43cqw] grid-cols-4 gap-x-[0.8cqw] gap-y-[0.7cqw]"
              : "-ml-1 mt-3 grid grid-cols-4 gap-x-2 gap-y-3"
            }
          >
            {profile.skills.map((skill) => (
              <li
                key={skill.id}
                className="group flex flex-col items-center text-center"
              >
                <div
                  className={
                    isDesktop
                      ? "flex h-[8.4cqw] w-[8.4cqw] items-center justify-center transition-transform duration-200 group-hover:scale-110"
                      : "flex aspect-square w-full max-w-[68px] items-center justify-center transition-transform duration-200 group-hover:scale-110"
                  }
                >
                  <SkillBadgeIcon id={skill.id} label={skill.label} className="h-full w-full" />
                </div>
                <span
                  className={
                    isDesktop
                      ? "mt-[0.3cqw] text-[1.48cqw] font-medium leading-[1.1] tracking-[0.025em] text-[var(--ink-primary)]"
                      : "mt-1.5 text-xs font-medium leading-tight tracking-[0.025em] text-[var(--ink-primary)]"
                  }
                >
                  {skill.label}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

function BubbleSocialIcon({ id }: { id: SocialBubbleItem["id"] }) {
  switch (id) {
    case "phone":
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true" className="h-[2.3cqw] w-[2.3cqw] shrink-0 fill-current">
          <path d="M6.62 10.79a15.05 15.05 0 0 0 6.59 6.59l2.2-2.2a1 1 0 0 1 1.02-.24c1.12.37 2.33.57 3.57.57a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1C10.61 21 3 13.39 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.24.2 2.45.57 3.57a1 1 0 0 1-.25 1.02l-2.2 2.2Z" />
        </svg>
      );
    case "email":
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true" className="h-[2.3cqw] w-[2.3cqw] shrink-0 fill-current">
          <path d="M3.5 5.5h17A1.5 1.5 0 0 1 22 7v10a1.5 1.5 0 0 1-1.5 1.5h-17A1.5 1.5 0 0 1 2 17V7a1.5 1.5 0 0 1 1.5-1.5Zm0 2v.35l8.5 5.3 8.5-5.3V7.5h-17Zm17 9v-6.3l-7.97 4.97a1 1 0 0 1-1.06 0L3.5 10.2v6.3h17Z" />
        </svg>
      );
    case "linkedin":
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true" className="h-[2.3cqw] w-[2.3cqw] shrink-0 fill-current">
          <path d="M4.5 3A1.5 1.5 0 0 1 6 4.5v15A1.5 1.5 0 0 1 4.5 21h15a1.5 1.5 0 0 0 1.5-1.5v-15A1.5 1.5 0 0 0 19.5 3h-15ZM4.5 3h15" fill="none" />
          <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14Zm-1.5 14.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75ZM6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68Zm1.39 9.94v-8.37H5.5v8.37h2.77Z" />
        </svg>
      );
    case "twitter":
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true" className="h-[2.15cqw] w-[2.15cqw] shrink-0 fill-current">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.45-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77Z" />
        </svg>
      );
    case "portfolio":
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true" className="h-[2.3cqw] w-[2.3cqw] shrink-0 fill-none stroke-current" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="9.5" />
          <path d="M2.8 12h18.4" />
          <path d="M12 2.5a14.5 14.5 0 0 1 0 19 14.5 14.5 0 0 1 0-19Z" />
        </svg>
      );
  }
}

type BubblePlacement = {
  positionClass: string;
  title: string;
};

const BACK_BUBBLE_LAYOUT: Record<SocialBubbleItem["id"], BubblePlacement> = {
  phone: {
    positionClass: "left-[2.8%] top-[8%]",
    title: "Call +91 9984488950",
  },
  portfolio: {
    positionClass: "left-[2.8%] top-[24.5%]",
    title: "Visit portfolio website",
  },
  linkedin: {
    positionClass: "right-[2.8%] top-[9%]",
    title: "Open LinkedIn profile",
  },
  twitter: {
    positionClass: "right-[2.8%] top-[49%]",
    title: "Open X (Twitter) profile",
  },
  email: {
    positionClass: "right-[2.8%] bottom-[11.5%]",
    title: "Send email to mayank642work@gmail.com",
  },
};

const CIRCUIT_TRACES: Array<{
  id: SocialBubbleItem["id"];
  d: string;
  nodeX: number;
  nodeY: number;
  delayMs: number;
}> = [
  // Phone -> hair / top-left of head
  { id: "phone", d: "M 190 74 L 348 74 L 382 108 L 452 108", nodeX: 452, nodeY: 108, delayMs: 0 },
  // Portfolio -> left hoodie sleeve
  { id: "portfolio", d: "M 285 182 L 285 248 L 352 315", nodeX: 352, nodeY: 315, delayMs: 70 },
  // LinkedIn -> right ear / side of head
  { id: "linkedin", d: "M 785 79 L 652 79 L 618 113 L 618 156 L 554 156", nodeX: 554, nodeY: 156, delayMs: 140 },
  // X / Twitter -> hoodie hood / upper-right back
  { id: "twitter", d: "M 795 312 L 692 312 L 642 262 L 618 262", nodeX: 618, nodeY: 262, delayMs: 210 },
  // Email -> right forearm / sleeve
  { id: "email", d: "M 776 476 L 776 420 L 728 372 L 690 372", nodeX: 690, nodeY: 372, delayMs: 280 },
];

function BackContactBubbles({ contacts }: { contacts: SocialBubbleItem[] }) {
  return (
    <div className="relative h-full w-full">
      {/* Sharp angular circuit trace lines drawn from pill origin to distinct parts of the person */}
      <svg
        viewBox="0 0 1000 576"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 h-full w-full"
      >
        {CIRCUIT_TRACES.map((trace) => (
          <g
            key={trace.id}
            style={{ "--trace-delay": `${trace.delayMs}ms` } as React.CSSProperties}
          >
            <path
              d={trace.d}
              pathLength={1}
              fill="none"
              stroke="var(--ink-primary)"
              strokeWidth="2.8"
              strokeLinejoin="miter"
              strokeLinecap="square"
              className="circuit-trace-path"
            />
            <g className="circuit-trace-node">
              <circle
                cx={trace.nodeX}
                cy={trace.nodeY}
                r="6.2"
                fill="var(--pill-bg)"
                stroke="var(--ink-primary)"
                strokeWidth="2.2"
              />
              <circle cx={trace.nodeX} cy={trace.nodeY} r="3" fill="var(--ink-primary)" />
            </g>
          </g>
        ))}
      </svg>

      {contacts.map((item) => {
        const placement = BACK_BUBBLE_LAYOUT[item.id];
        const isExternal = item.href.startsWith("http");

        return (
          <a
            key={item.id}
            href={item.href}
            title={placement.title}
            aria-label={placement.title}
            target={isExternal ? "_blank" : undefined}
            rel={isExternal ? "noopener noreferrer" : undefined}
            className={`group absolute z-10 ${placement.positionClass} inline-flex items-center gap-[0.9cqw] whitespace-nowrap rounded-full border-[0.26cqw] border-[var(--ink-primary)] bg-[var(--pill-bg)] px-[1.6cqw] py-[0.55cqw] text-[2.15cqw] font-semibold leading-none tracking-[0.02em] text-[var(--ink-primary)] shadow-[0_0.28cqw_0_var(--ink-primary)] transition-transform duration-150 hover:-translate-y-[0.18cqw] hover:bg-[var(--pill-hover)] hover:shadow-[0_0.42cqw_0_var(--ink-primary)] active:translate-y-0`}
          >
            <BubbleSocialIcon id={item.id} />
            <span>{item.label}</span>
          </a>
        );
      })}
    </div>
  );
}

const BASE_CARD_TRANSFORM =
  "translate3d(-0.3%, 0.3%, 0) scale(1.01) rotateX(0deg) rotateY(0deg)";

export default function PortfolioHero({ profile }: PortfolioHeroProps) {
  const [theme, setTheme] = useState<ThemeMode>("light");
  const themeRef = useRef<ThemeMode>("light");
  const [isDesktop, setIsDesktop] = useState(false);

  const trackRef = useRef<HTMLDivElement | null>(null);
  const sectionRef = useRef<HTMLElement | null>(null);
  const tiltCardRef = useRef<HTMLDivElement | null>(null);
  const tiltRafRef = useRef<number | null>(null);
  const lastScrollPerfRef = useRef<number>(0);

  const liveDesktopRef = useRef<HTMLDivElement | null>(null);
  const desktopCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const desktopBackOverlayRef = useRef<HTMLDivElement | null>(null);
  const desktopCtxRef = useRef<CanvasRenderingContext2D | null>(null);
  const lastDesktopFrameRef = useRef<DrawableFlipFrame | null>(null);
  const switchFlipThemeRef = useRef<((nextTheme: ThemeMode) => void) | null>(null);

  const currentFrameRef = useRef(0);
  const flipProgressRef = useRef<number | null>(null);
  const flipTargetRef = useRef(0);
  const framesReadyRef = useRef(false);
  const isFlippingRef = useRef(false);
  const isBackVisibleRef = useRef(false);

  const applyTiltTransform = useCallback((rx: number, ry: number) => {
    const el = tiltCardRef.current;
    if (!el) return;
    el.style.transform = `translate3d(-0.3%, 0.3%, 0) scale(1.01) rotateX(${rx}deg) rotateY(${ry}deg)`;
  }, []);

  // Direct DOM opacity swap on pre-promoted GPU layers (zero React re-renders, zero GPU texture eviction)
  const applyFlippingDomState = useCallback((active: boolean) => {
    if (isFlippingRef.current === active) return;
    isFlippingRef.current = active;

    if (active) {
      if (tiltRafRef.current !== null) {
        cancelAnimationFrame(tiltRafRef.current);
        tiltRafRef.current = null;
      }
      if (tiltCardRef.current) {
        tiltCardRef.current.style.transition = "none";
        tiltCardRef.current.style.transform = BASE_CARD_TRANSFORM;
      }
    } else if (tiltCardRef.current) {
      tiltCardRef.current.style.transition = "";
    }

    sectionRef.current?.classList.toggle("is-flipping", active);

    if (liveDesktopRef.current) {
      liveDesktopRef.current.style.opacity = active ? "0" : "1";
      liveDesktopRef.current.style.pointerEvents = active ? "none" : "auto";
    }
    if (desktopCanvasRef.current) {
      desktopCanvasRef.current.style.opacity = active ? "1" : "0";
    }
  }, []);

  const applyBackOverlayState = useCallback((showBack: boolean) => {
    if (isBackVisibleRef.current === showBack) return;
    isBackVisibleRef.current = showBack;

    for (const overlay of [desktopBackOverlayRef.current]) {
      if (!overlay) continue;
      overlay.style.opacity = showBack ? "1" : "0";
      overlay.style.pointerEvents = showBack ? "auto" : "none";
      overlay.classList.toggle("is-back-visible", showBack);
    }
  }, []);

  useEffect(() => {
    let initial: ThemeMode = "light";
    try {
      const saved = window.localStorage.getItem("avefold-theme");
      if (saved === "light" || saved === "dark") {
        initial = saved;
      } else if (document.documentElement.dataset.theme === "light") {
        initial = "light";
      }
    } catch {
      // Keep the default light theme when storage is unavailable.
    }
    themeRef.current = initial;
    document.documentElement.dataset.theme = initial;
    setTheme(initial);
  }, []);

  const toggleTheme = useCallback(() => {
    const next: ThemeMode = themeRef.current === "dark" ? "light" : "dark";
    themeRef.current = next;
    document.documentElement.dataset.theme = next;
    try {
      window.localStorage.setItem("avefold-theme", next);
    } catch {
      // Ignore storage errors
    }
    switchFlipThemeRef.current?.(next);
    setTheme(next);
  }, []);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 768px)");
    const update = () => setIsDesktop(desktop.matches);
    update();
    desktop.addEventListener("change", update);
    return () => desktop.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!isDesktop) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const startPx = 6;
    let animationRaf: number | null = null;
    let lastTick: number | null = null;
    let lastScrollY = window.scrollY;
    let scrollDirection = 0;
    let directionDistance = 0;

    let activeTheme: ThemeMode = themeRef.current;
    let activeFrames = cachedFlipFramesByTheme[activeTheme];
    let activeUnsubscribe: (() => void) | null = null;

    framesReadyRef.current = activeFrames.some(Boolean);
    if (flipProgressRef.current === null) {
      const initial = lastScrollY > startPx ? 1 : 0;
      flipProgressRef.current = initial;
      flipTargetRef.current = initial;
    }
    lastDesktopFrameRef.current = null;

    const findNearestFlipFrame = (targetIndex: number) => {
      if (activeFrames[targetIndex]) {
        return activeFrames[targetIndex];
      }
      for (let offset = 1; offset < FLIP_FRAME_COUNT; offset++) {
        const before = targetIndex - offset;
        if (before >= 0 && activeFrames[before]) {
          return activeFrames[before];
        }
        const after = targetIndex + offset;
        if (after < FLIP_FRAME_COUNT && activeFrames[after]) {
          return activeFrames[after];
        }
      }
      return undefined;
    };

    const drawFlipFrame = (index: number) => {
      const clamped = Math.max(
        0,
        Math.min(FLIP_FRAME_COUNT - 1, Math.round(index))
      );
      currentFrameRef.current = clamped;
      const frame = findNearestFlipFrame(clamped);
      if (!frame) return false;

      const desktopCanvas = desktopCanvasRef.current;
      if (desktopCanvas && desktopCanvas.clientWidth > 0) {
        if (lastDesktopFrameRef.current !== frame) {
          if (!desktopCtxRef.current) {
            desktopCtxRef.current = desktopCanvas.getContext("2d", {
              alpha: false,
            });
          }
          const dCtx = desktopCtxRef.current;
          if (dCtx) {
            dCtx.drawImage(frame, 0, 0, FLIP_WIDTH, FLIP_HEIGHT);
            lastDesktopFrameRef.current = frame;
            desktopCanvas.dataset.currentFrame = String(clamped);
          }
        }
      }

      return true;
    };

    const renderProgress = (preserveActiveOnPendingTheme = false) => {
      const progress = flipProgressRef.current ?? 0;
      const eased = progress * progress * (3 - 2 * progress);
      const hasDrawn = drawFlipFrame(eased * (FLIP_FRAME_COUNT - 1));
      if (!hasDrawn && preserveActiveOnPendingTheme && isFlippingRef.current) {
        return;
      }
      const active = progress > 0 && hasDrawn;
      applyFlippingDomState(active);
      applyBackOverlayState(active && progress >= 0.98);
    };

    const tick = (time: number) => {
      animationRaf = null;
      const elapsed = lastTick === null ? 0 : Math.min(64, time - lastTick);
      lastTick = time;
      const progress = flipProgressRef.current ?? 0;
      const target = flipTargetRef.current;
      const step = elapsed / 950;
      flipProgressRef.current = target > progress
        ? Math.min(target, progress + step)
        : Math.max(target, progress - step);
      renderProgress();
      if (flipProgressRef.current !== target) {
        animationRaf = requestAnimationFrame(tick);
      } else {
        lastTick = null;
      }
    };

    const playTo = (target: number) => {
      flipTargetRef.current = target;
      if (reducedMotion.matches) {
        if (animationRaf !== null) cancelAnimationFrame(animationRaf);
        animationRaf = null;
        lastTick = null;
        flipProgressRef.current = target;
        renderProgress();
      } else if (animationRaf === null && flipProgressRef.current !== target && framesReadyRef.current) {
        lastTick = null;
        animationRaf = requestAnimationFrame(tick);
      }
    };

    const onScroll = () => {
      const y = window.scrollY;
      const delta = y - lastScrollY;
      lastScrollY = y;
      if (delta === 0) return;
      lastScrollPerfRef.current = performance.now();
      if (y <= startPx) {
        scrollDirection = 0;
        directionDistance = 0;
        playTo(0);
        return;
      }
      const direction = Math.sign(delta);
      if (direction !== scrollDirection) {
        scrollDirection = direction;
        directionDistance = 0;
      }
      directionDistance += Math.abs(delta);
      if (directionDistance >= 12) {
        playTo(direction > 0 ? 1 : 0);
        directionDistance = 0;
      }
    };

    const handleFrameLoaded = (loadedIndex: number) => {
      framesReadyRef.current = true;
      if (
        loadedIndex === currentFrameRef.current ||
        lastDesktopFrameRef.current === null ||
        !activeFrames[currentFrameRef.current]
      ) {
        drawFlipFrame(currentFrameRef.current);
      }
      renderProgress();
      playTo(flipTargetRef.current);
    };

    switchFlipThemeRef.current = (nextTheme: ThemeMode) => {
      if (activeTheme !== nextTheme) {
        activeTheme = nextTheme;
        activeFrames = cachedFlipFramesByTheme[nextTheme];
        framesReadyRef.current = activeFrames.some(Boolean);
        activeUnsubscribe?.();
        activeUnsubscribe = subscribeFlipFrames(nextTheme, handleFrameLoaded);
      }
      renderProgress(true);
      playTo(flipTargetRef.current);
    };

    activeUnsubscribe = subscribeFlipFrames(activeTheme, handleFrameLoaded);

    if (framesReadyRef.current) {
      renderProgress();
      playTo(flipTargetRef.current);
    }

    const handleResize = () => {
      lastDesktopFrameRef.current = null;
      renderProgress();
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", handleResize, { passive: true });

    return () => {
      switchFlipThemeRef.current = null;
      activeUnsubscribe?.();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", handleResize);
      if (animationRaf !== null) {
        cancelAnimationFrame(animationRaf);
      }
      if (tiltRafRef.current !== null) {
        cancelAnimationFrame(tiltRafRef.current);
        tiltRafRef.current = null;
      }
    };
  }, [isDesktop, applyFlippingDomState, applyBackOverlayState]);

  useEffect(() => {
    switchFlipThemeRef.current?.(theme);
  }, [theme, isDesktop]);

  const handlePointerMove = useCallback(
    (event: React.PointerEvent<HTMLElement>) => {
      if (
        isFlippingRef.current ||
        event.pointerType !== "mouse" ||
        performance.now() - lastScrollPerfRef.current < 180
      ) {
        return;
      }
      const rect = event.currentTarget.getBoundingClientRect();
      const nx = (event.clientX - rect.left) / rect.width - 0.5;
      const ny = (event.clientY - rect.top) / rect.height - 0.5;
      const rx = Number((-ny * 2.2).toFixed(2));
      const ry = Number((nx * 2.6).toFixed(2));

      if (tiltRafRef.current !== null) {
        cancelAnimationFrame(tiltRafRef.current);
      }
      tiltRafRef.current = requestAnimationFrame(() => {
        tiltRafRef.current = null;
        if (
          !isFlippingRef.current &&
          performance.now() - lastScrollPerfRef.current >= 180
        ) {
          applyTiltTransform(rx, ry);
        }
      });
    },
    [applyTiltTransform]
  );

  const handlePointerLeave = useCallback(() => {
    if (tiltRafRef.current !== null) {
      cancelAnimationFrame(tiltRafRef.current);
      tiltRafRef.current = null;
    }
    if (tiltCardRef.current) {
      tiltCardRef.current.style.transform = BASE_CARD_TRANSFORM;
    }
  }, []);

  return (
    <div
      ref={trackRef}
      className="relative w-full bg-[var(--ground-parchment)] md:h-[calc(100vh+1400px)]"
    >
      {/* Tactile hand-drawn Dark / Light theme toggle */}
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
        className="fixed right-4 top-4 z-50 inline-flex items-center gap-2 rounded-full border-2 border-[var(--ink-primary)] bg-[var(--pill-bg)] px-3.5 py-1.5 text-sm font-semibold tracking-wide text-[var(--ink-primary)] shadow-[0_2px_0_var(--ink-primary)] transition-transform duration-150 hover:-translate-y-0.5 hover:bg-[var(--pill-hover)] active:translate-y-0"
      >
        {theme === "dark" ? (
          <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 fill-none stroke-current" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 fill-current">
            <path d="M20.354 15.354A9 9 0 0 1 8.646 3.646 9.003 9.003 0 0 0 12 21a9.003 9.003 0 0 0 8.354-5.646Z" />
          </svg>
        )}
        <span>{theme === "dark" ? "Light" : "Dark"}</span>
      </button>

      <section
        ref={sectionRef}
        aria-label={`${profile.name} portfolio hero`}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className="sticky top-0 hidden h-[100vh] w-full overflow-hidden bg-[var(--ground-parchment)] md:block"
      >
        {/* Desktop / Tablet: full-scene hand-held card stage matching background.svg */}
        <div
          ref={liveDesktopRef}
          className="hidden min-h-[100vh] w-full items-end justify-start will-change-[opacity] md:flex"
          style={{ perspective: "1400px", opacity: 1 }}
        >
          <div
            ref={tiltCardRef}
            className="tilt-card relative aspect-[328/197] w-[min(100vw,calc(100vh*328/197))] origin-[20%_78%] transition-transform duration-300 ease-out"
            style={{
              transform: BASE_CARD_TRANSFORM,
            }}
          >
            {/* Both SVGs remain mounted & pre-decoded so theme switching is synchronous and instant */}
            <img
              src={profile.artwork.backgroundSrc}
              alt={profile.artwork.backgroundAlt}
              loading="eager"
              decoding="sync"
              draggable={false}
              className="bg-artwork-light pointer-events-none block h-full w-full select-none"
            />
            <img
              src="/background-dark.svg?v=2"
              alt=""
              aria-hidden="true"
              loading="eager"
              decoding="sync"
              draggable={false}
              className="bg-artwork-dark pointer-events-none absolute inset-0 block h-full w-full select-none"
            />

            {/* Interactive card overlay mapped directly onto the card area (x=94..304) */}
            <div className="card-stage absolute left-[28.66%] top-[20.8%] h-[60.4%] w-[64.02%]">
              {/* Subtle, non-uniform broken ink border at the top-right corner */}
              <svg
                viewBox="0 0 210 119"
                preserveAspectRatio="none"
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
              >
                <path
                  d="M136 0.55 Q143 0.35 149 0.5"
                  fill="none"
                  stroke="var(--ink-primary)"
                  strokeWidth="0.45"
                  strokeLinecap="round"
                  opacity="0.34"
                />
                <path
                  d="M155 0.45 Q174 0.25 191 0.4 Q202 0.45 209.4 0.45 Q209.7 0.5 209.6 1.6 Q209.4 13 209.2 26"
                  fill="none"
                  stroke="var(--ink-primary)"
                  strokeWidth="0.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity="0.48"
                />
                <path
                  d="M186 0.38 Q201 0.42 209.4 0.46 Q209.65 5.5 209.45 14"
                  fill="none"
                  stroke="var(--ink-primary)"
                  strokeWidth="0.35"
                  strokeLinecap="round"
                  opacity="0.32"
                />
                <path
                  d="M209.15 31.5 Q209.05 36.5 209.0 41"
                  fill="none"
                  stroke="var(--ink-primary)"
                  strokeWidth="0.42"
                  strokeLinecap="round"
                  opacity="0.3"
                />
              </svg>

              {/* Left side of the card: dp.svg animated typing illustration */}
              <div className="pointer-events-none absolute bottom-[2%] left-[7.5%] top-[2%] w-[41%] overflow-hidden select-none">
                <AnimatedCharacter
                  src={profile.artwork.leftIllustrationSrc}
                  alt={profile.artwork.leftIllustrationAlt}
                  theme="light"
                  className="dp-artwork-blend -ml-[22.5%] h-full w-[122.5%] max-w-none"
                />
              </div>

              {/* Right side of the card */}
              <div className="absolute bottom-[7%] left-[52.5%] right-[1.5%] top-[4%]">
                <CardDetails
                  profile={profile}
                  variant="desktop"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Desktop flat 2D GPU-composited flip stage (outside 3D perspective tree) */}
        <div className="pointer-events-none absolute bottom-0 left-0 hidden aspect-[16/9] w-[min(100vw,calc(100vh*16/9))] md:block">
          <canvas
            ref={desktopCanvasRef}
            width={FLIP_WIDTH}
            height={FLIP_HEIGHT}
            aria-hidden="true"
            data-current-frame=""
            style={{ opacity: 0 }}
            className="block h-full w-full will-change-[opacity]"
          />

          {/* Interactive card-back contact speech bubbles aligned to flipped card area */}
          <div
            ref={desktopBackOverlayRef}
            style={{ opacity: 0, pointerEvents: "none" }}
            className="card-stage absolute left-[29%] top-[21.8%] z-10 h-[57.5%] w-[56.15%] transition-opacity duration-200"
          >
            <BackContactBubbles contacts={profile.backContacts} />
          </div>
        </div>

        {/* Uniform paper grain overlay across both live card and flip sequence */}
        <div
          aria-hidden="true"
          className="paper-grain pointer-events-none absolute inset-0 z-20"
        />
      </section>

      {/* On phones, both sides of the card share the normal page scroll. */}
      <section
        aria-label={`${profile.name} portfolio`}
        className="paper-grain min-h-[100svh] px-4 pb-8 pt-20 md:hidden"
      >
        <div className="mx-auto w-full max-w-[480px] rounded-[4px] border-[2.5px] border-[var(--ink-primary)] bg-[var(--card-cream)] p-5 shadow-[0_14px_34px_rgba(0,0,0,0.20)]">
          <div className="mb-5 flex items-center justify-center rounded-[2px] border border-[#1C100B]/10 bg-[#FAF8F4] p-1.5">
            <AnimatedCharacter
              src={profile.artwork.leftIllustrationSrc}
              alt={profile.artwork.leftIllustrationAlt}
              theme="light"
              className="dp-artwork-blend aspect-[1376/768] w-full select-none"
            />
          </div>
          <CardDetails profile={profile} variant="mobile" />

          <div className="mt-6 border-t border-[var(--ink-primary)]/30 pt-5">
            <h2 className="text-xl font-extrabold tracking-[0.06em] text-[var(--ink-primary)]">connect with me</h2>
            <NextImage
              src={profile.artwork.backIllustrationSrc}
              alt="Illustration of Mayank working at his desk, viewed from behind"
              width={1376}
              height={768}
              className="mt-3 w-full rounded-[2px] border border-[#1C100B]/10 bg-[#FAF8F4]"
            />
            <ul className="mt-3 flex flex-col gap-2">
              {profile.backContacts.map((item) => {
                const external = item.href.startsWith("http");
                return (
                  <li key={item.id}>
                    <a
                      href={item.href}
                      target={external ? "_blank" : undefined}
                      rel={external ? "noopener noreferrer" : undefined}
                      className="block break-words rounded-lg border border-[var(--ink-primary)]/50 bg-[var(--pill-bg)] px-3 py-2 text-base text-[var(--ink-primary)] hover:bg-[var(--pill-hover)] focus-visible:outline-2 focus-visible:outline-offset-2"
                    >
                      <span className="mr-2 font-bold capitalize">{item.id}</span>
                      {item.label}
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
