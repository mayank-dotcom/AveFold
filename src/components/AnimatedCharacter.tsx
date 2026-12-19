"use client";

import { useEffect, useId, useRef, useState } from "react";
import gsap from "gsap";

interface AnimatedCharacterProps {
  src: string;
  alt: string;
  className?: string;
  theme?: "light" | "dark";
}

const RAW_FRAME_START = 32;
const RAW_FRAME_END = 240;
// Stride-2 sampling (105 frames @ ~20fps anime cadence) cuts GPU VRAM by >75%
// so flip_the_card textures never get LRU-evicted during reverse scrolling
const FRAME_STRIDE = 2;
const STRETCH_FRAME_NUMS: number[] = [];
for (let n = RAW_FRAME_START; n <= RAW_FRAME_END; n += FRAME_STRIDE) {
  STRETCH_FRAME_NUMS.push(n);
}
if (STRETCH_FRAME_NUMS[STRETCH_FRAME_NUMS.length - 1] !== RAW_FRAME_END) {
  STRETCH_FRAME_NUMS.push(RAW_FRAME_END);
}

const FRAME_COUNT = STRETCH_FRAME_NUMS.length;
const FRAME_WIDTH = 640;
const FRAME_HEIGHT = 360;

type DrawableFrame = ImageBitmap | HTMLImageElement;

type ThemeMode = "light" | "dark";

const BAKED_DP_SRC: Record<ThemeMode, string> = {
  light: "/baked/dp.png",
  dark: "/baked/dark/dp.png?v=4",
};

const BAKED_FRAME_URLS: Record<ThemeMode, string[]> = {
  light: STRETCH_FRAME_NUMS.map(
    (n) => `/baked/frame_${String(n).padStart(6, "0")}.webp`
  ),
  dark: STRETCH_FRAME_NUMS.map(
    (n) => `/baked/dark/frame_${String(n).padStart(6, "0")}.webp?v=4`
  ),
};

const FALLBACK_SVG_URLS: string[] = STRETCH_FRAME_NUMS.map(
  (n) => `/frame_${String(n).padStart(6, "0")}.svg`
);

const cachedFramesPromiseByTheme: Record<
  ThemeMode,
  Promise<(DrawableFrame | undefined)[]> | null
> = {
  light: null,
  dark: null,
};

const cachedStretchFramesByTheme: Record<
  ThemeMode,
  (DrawableFrame | undefined)[]
> = {
  light: new Array(FRAME_COUNT),
  dark: new Array(FRAME_COUNT),
};
let lastGlobalScrollTime = 0;
let scrollTrackerInstalled = false;

function ensureScrollTracker() {
  if (scrollTrackerInstalled || typeof window === "undefined") return;
  scrollTrackerInstalled = true;
  window.addEventListener(
    "scroll",
    () => {
      lastGlobalScrollTime = performance.now();
    },
    { passive: true }
  );
}

async function waitUntilScrollIdle() {
  if (typeof window === "undefined") return;
  while (
    window.scrollY > 4 ||
    performance.now() - lastGlobalScrollTime < 2200
  ) {
    await new Promise((r) => setTimeout(r, 400));
  }
}

async function decodeBitmapFromUrl(url: string): Promise<DrawableFrame> {
  const res = await fetch(url, { cache: "force-cache" });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  const blob = await res.blob();
  if (typeof createImageBitmap === "function") {
    return await createImageBitmap(blob, {
      resizeWidth: FRAME_WIDTH,
      resizeHeight: FRAME_HEIGHT,
      resizeQuality: "medium",
    });
  }
  return await loadFallbackSvgAsBitmap(url);
}

function loadFallbackSvgAsBitmap(url: string): Promise<DrawableFrame> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = async () => {
      try {
        const off = document.createElement("canvas");
        off.width = FRAME_WIDTH;
        off.height = FRAME_HEIGHT;
        const ctx = off.getContext("2d");
        if (ctx && typeof createImageBitmap === "function") {
          ctx.drawImage(img, 0, 0, FRAME_WIDTH, FRAME_HEIGHT);
          img.src = "";
          const bmp = await createImageBitmap(off);
          resolve(bmp);
          return;
        }
      } catch {
        // Fallback to image element
      }
      resolve(img);
    };
    img.onerror = () => reject(new Error(`Failed to load ${url}`));
    img.src = url;
  });
}

function yieldToIdle(): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window !== "undefined" && "requestIdleCallback" in window) {
      (
        window as Window & {
          requestIdleCallback: (
            cb: () => void,
            opts?: { timeout: number }
          ) => number;
        }
      ).requestIdleCallback(() => resolve(), { timeout: 120 });
    } else {
      setTimeout(resolve, 24);
    }
  });
}

function preloadStretchFrames(
  theme: ThemeMode
): Promise<(DrawableFrame | undefined)[]> {
  if (cachedFramesPromiseByTheme[theme]) {
    return cachedFramesPromiseByTheme[theme]!;
  }

  const urls = BAKED_FRAME_URLS[theme];
  const frames = cachedStretchFramesByTheme[theme];

  cachedFramesPromiseByTheme[theme] = (async () => {
    const batchSize = 4;

    for (let start = 0; start < FRAME_COUNT; start += batchSize) {
      // Never compete with active or recent scrolling (down or up)
      await waitUntilScrollIdle();

      const end = Math.min(start + batchSize, FRAME_COUNT);
      const batch: Promise<void>[] = [];

      for (let i = start; i < end; i++) {
        batch.push(
          decodeBitmapFromUrl(urls[i])
            .catch(() => loadFallbackSvgAsBitmap(FALLBACK_SVG_URLS[i]))
            .then((frame) => {
              frames[i] = frame;
            })
            .catch(() => {
              // Skip missing frame cleanly
            })
        );
      }

      await Promise.all(batch);
      await yieldToIdle();
    }

    return frames;
  })();

  return cachedFramesPromiseByTheme[theme]!;
}

export default function AnimatedCharacter({
  src,
  alt,
  className,
  theme = "dark",
}: AnimatedCharacterProps) {
  const uid = useId().replace(/:/g, "");
  const maskBaseId = `dp-mask-base-${uid}`;
  const clipHeadId = `dp-clip-head-${uid}`;
  const clipFarHandId = `dp-clip-far-hand-${uid}`;
  const clipNearHandId = `dp-clip-near-hand-${uid}`;
  const screenGlowId = `dp-screen-glow-${uid}`;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ctxRef = useRef<CanvasRenderingContext2D | null>(null);
  const lastDrawnIndexRef = useRef<number>(-1);
  const activeTimelineRef = useRef<gsap.core.Timeline | null>(null);

  const [isStretching, setIsStretching] = useState(false);
  const [imageHref, setImageHref] = useState(BAKED_DP_SRC[theme]);

  useEffect(() => {
    const targetSrc = BAKED_DP_SRC[theme];
    setImageHref(targetSrc);
    let active = true;
    const probe = new Image();
    probe.onerror = () => {
      if (active) setImageHref(src);
    };
    probe.src = targetSrc;
    return () => {
      active = false;
    };
  }, [src, theme]);

  const headPoly =
    "745,0 1115,0 1110,215 1068,285 1045,326 1008,358 958,382 912,374 848,360 812,320 774,272 745,190";
  const farHandPoly =
    "686,542 660,531 616,530 588,540 558,558 534,586 534,620 546,637 564,632 586,612 628,596 664,589 682,594";
  const nearHandPoly =
    "814,620 752,608 696,596 662,587 624,596 580,614 552,634 534,658 520,692 526,714 548,726 570,736 592,734 622,712 642,704 670,698 712,716 766,732 805,726";

  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    ensureScrollTracker();

    let cancelled = false;
    let delayedCall: gsap.core.Tween | null = null;

    const handleScrollPause = () => {
      if (window.scrollY > 4) {
        activeTimelineRef.current?.pause();
      } else {
        activeTimelineRef.current?.resume();
      }
    };
    window.addEventListener("scroll", handleScrollPause, { passive: true });

    const drawFrame = (frames: (DrawableFrame | undefined)[], index: number) => {
      if (window.scrollY > 4) return;
      const container = containerRef.current;
      const canvas = canvasRef.current;
      if (!canvas || !container || container.clientWidth === 0) return;

      const clamped = Math.max(0, Math.min(FRAME_COUNT - 1, Math.round(index)));
      if (clamped === lastDrawnIndexRef.current) return;

      const img = frames[clamped];
      if (!img) return;

      if (!ctxRef.current) {
        ctxRef.current = canvas.getContext("2d");
      }
      const ctx = ctxRef.current;
      if (!ctx) return;

      lastDrawnIndexRef.current = clamped;
      ctx.clearRect(0, 0, FRAME_WIDTH, FRAME_HEIGHT);
      ctx.drawImage(img, 0, 0, FRAME_WIDTH, FRAME_HEIGHT);
    };

    const preloadTimer = window.setTimeout(() => {
      if (cancelled) return;
      if (containerRef.current && containerRef.current.clientWidth === 0) {
        return;
      }

      preloadStretchFrames(theme)
        .then((frames) => {
          if (cancelled) return;

          const scheduleNextStretch = (minSec: number, maxSec: number) => {
            if (cancelled) return;
            const waitSec = gsap.utils.random(minSec, maxSec);
            delayedCall = gsap.delayedCall(waitSec, () => {
              if (cancelled) return;

              if (
                window.scrollY > 4 ||
                performance.now() - lastGlobalScrollTime < 1500 ||
                !containerRef.current ||
                containerRef.current.clientWidth === 0
              ) {
                scheduleNextStretch(4, 7);
                return;
              }

              const proxy = { frame: 0 };
              lastDrawnIndexRef.current = -1;
              drawFrame(frames, 0);
              setIsStretching(true);

              const tl = gsap.timeline({
                onComplete: () => {
                  if (cancelled) return;
                  activeTimelineRef.current = null;
                  setIsStretching(false);
                  scheduleNextStretch(8, 16);
                },
              });
              activeTimelineRef.current = tl;

              tl.to(proxy, {
                frame: FRAME_COUNT - 1,
                duration: 6.2,
                ease: "none",
                snap: { frame: 1 },
                onUpdate: () => drawFrame(frames, proxy.frame),
              });

              tl.to({}, { duration: 1.0 });

              tl.to(proxy, {
                frame: 0,
                duration: 4.6,
                ease: "none",
                snap: { frame: 1 },
                onUpdate: () => drawFrame(frames, proxy.frame),
              });
            });
          };

          scheduleNextStretch(4.5, 7.5);
        })
        .catch(() => {
          // Keep typing animation active if stretch frames fail to preload
        });
    }, 2800);

    return () => {
      cancelled = true;
      window.removeEventListener("scroll", handleScrollPause);
      window.clearTimeout(preloadTimer);
      delayedCall?.kill();
      activeTimelineRef.current?.kill();
      activeTimelineRef.current = null;
    };
  }, [theme]);

  return (
    <div
      ref={containerRef}
      className={`relative ${className ?? ""} ${
        isStretching ? "is-flipping" : ""
      }`}
    >
      <svg
        viewBox="0 0 1376 768"
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label={alt}
        className={`h-full w-full ${isStretching ? "opacity-0" : "opacity-100"}`}
      >
        <defs>
          <clipPath id={clipHeadId}>
            <polygon points={headPoly} />
          </clipPath>

          <clipPath id={clipFarHandId}>
            <polygon points={farHandPoly} />
          </clipPath>

          <clipPath id={clipNearHandId}>
            <polygon points={nearHandPoly} />
          </clipPath>

          <mask id={maskBaseId}>
            <rect x="0" y="0" width="1376" height="768" fill="#FFFFFF" />
            <polygon points={headPoly} fill="#000000" />
            <polygon points={farHandPoly} fill="#000000" />
            <polygon points={nearHandPoly} fill="#000000" />
          </mask>

          <radialGradient id={screenGlowId} cx="36%" cy="54%" r="52%">
            <stop offset="0%" stopColor="#F5D34C" stopOpacity="0.24" />
            <stop offset="52%" stopColor="#F5D34C" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#F5D34C" stopOpacity="0" />
          </radialGradient>
        </defs>

        <g
          fill="none"
          stroke="#191919"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M524 595 L584 591" strokeWidth="3.2" />
          <path d="M526 704 L594 692" strokeWidth="2.4" opacity="0.72" />
          <path d="M536 720 L612 706" strokeWidth="2.4" opacity="0.72" />
          <path d="M554 734 L630 718" strokeWidth="2.4" opacity="0.65" />
          <path d="M552 699 L576 730" strokeWidth="2.2" opacity="0.6" />
          <path d="M582 694 L606 724" strokeWidth="2.2" opacity="0.6" />
        </g>

        <g mask={`url(#${maskBaseId})`}>
          <image href={imageHref} x="0" y="0" width="1376" height="768" />
        </g>

        <ellipse
          cx="420"
          cy="470"
          rx="200"
          ry="275"
          fill={`url(#${screenGlowId})`}
          className="dp-screen-flicker"
        />

        <g transform="translate(948, 346)">
          <g className="dp-head-nod">
            <g transform="translate(-948, -346)">
              <g clipPath={`url(#${clipHeadId})`}>
                <image href={imageHref} x="0" y="0" width="1376" height="768" />
              </g>

              <g className="dp-eyelids">
                <ellipse cx="800" cy="231" rx="8" ry="10" fill="#FFFFFF" />
                <path
                  d="M792 232 Q800 238 808 231"
                  fill="none"
                  stroke="#191919"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                <ellipse cx="861" cy="222" rx="10" ry="13" fill="#FFFFFF" />
                <path
                  d="M850 223 Q861 230 872 222"
                  fill="none"
                  stroke="#191919"
                  strokeWidth="3.4"
                  strokeLinecap="round"
                />
              </g>
            </g>
          </g>
        </g>

        <g transform="translate(682, 568)">
          <g className="dp-hand-far">
            <g transform="translate(-682, -568)">
              <g clipPath={`url(#${clipFarHandId})`}>
                <image href={imageHref} x="0" y="0" width="1376" height="768" />
              </g>
            </g>
          </g>
        </g>

        <g transform="translate(808, 675)">
          <g className="dp-hand-near">
            <g transform="translate(-808, -675)">
              <g clipPath={`url(#${clipNearHandId})`}>
                <image href={imageHref} x="0" y="0" width="1376" height="768" />
              </g>
            </g>
          </g>
        </g>

        <g
          fill="none"
          stroke="#191919"
          strokeWidth="3.2"
          strokeLinecap="round"
          className="dp-tap-far"
        >
          <path d="M518 566 L531 574" />
          <path d="M527 546 L538 558" />
        </g>

        <g
          fill="none"
          stroke="#191919"
          strokeWidth="3.2"
          strokeLinecap="round"
          className="dp-tap-near"
        >
          <path d="M494 646 L510 655" />
          <path d="M506 624 L519 637" />
        </g>
      </svg>

      <canvas
        ref={canvasRef}
        width={FRAME_WIDTH}
        height={FRAME_HEIGHT}
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 h-full w-full object-contain ${
          isStretching ? "opacity-100" : "opacity-0"
        }`}
      />
    </div>
  );
}
