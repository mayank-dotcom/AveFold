import type { SkillIconKey } from "@/data/profile";

interface SkillBadgeIconProps {
  id: SkillIconKey;
  label?: string;
  className?: string;
}

const IMAGE_SKILL_MAP: Partial<
  Record<
    SkillIconKey,
    {
      src: string;
      bg: string;
      imgClass: string;
      boxPath: string;
      innerPath: string;
    }
  >
> = {
  mongodb: {
    src: "/skills/mongodb.png",
    bg: "#DCEAD2",
    imgClass:
      "h-[76%] w-[76%] object-contain mix-blend-multiply brightness-[1.04] contrast-[1.06]",
    boxPath:
      "M7 8.5 Q31 5.5 55.5 7.5 Q59 8 58.5 12 Q59.5 33 58 53.5 Q57.5 58 53 58 Q31 59.5 9.5 57.5 Q5.5 57 5.5 52.5 Q4.5 31 6 12 Q6 9 7 8.5 Z",
    innerPath: "M10.5 10.5 Q31 9 53.5 10",
  },
  langchain: {
    src: "/skills/langchain.jpg",
    bg: "#F5E5B8",
    imgClass:
      "h-full w-full scale-[1.12] object-contain brightness-[1.08] contrast-[1.08]",
    boxPath:
      "M6.5 8 Q32 6.5 56 8.5 Q59 9 58.5 13 Q58 34 59 53 Q58.5 57.5 54 58 Q33 58.5 8.5 58 Q5 57.5 5.5 53 Q6 32 5 11.5 Q5.2 8.2 6.5 8 Z",
    innerPath: "M10 54.5 Q32 55.5 54 54.5",
  },
  electron: {
    src: "/skills/electron.png",
    bg: "#D9E9EE",
    imgClass:
      "h-[80%] w-[80%] object-contain brightness-[1.08] contrast-[1.08]",
    boxPath:
      "M7.5 7.5 Q32 6 55 8 Q58.5 8.5 58.5 12.5 Q59.5 32 58 54 Q57.5 58 53.5 58.5 Q31 57.5 9 58.5 Q5.5 58 5.5 54 Q5 32 6 11 Q6.2 7.8 7.5 7.5 Z",
    innerPath: "M54.5 12 Q55.5 32 54.5 52",
  },
  nodejs: {
    src: "/nodejs.png",
    bg: "#E6EED8",
    imgClass:
      "h-full w-full scale-[1.7] -translate-y-[2%] object-contain brightness-[1.05] contrast-[1.06]",
    boxPath:
      "M7 8 Q31 6 55.5 8 Q58.5 8.5 58.5 12.5 Q59 33 58 53.5 Q57.5 58 53 58 Q31 59 9 57.5 Q5.5 57 5.5 52.5 Q5 31 6 11.5 Q6.2 8.2 7 8 Z",
    innerPath: "M10 10.5 Q32 9 54 10.5",
  },
  colab: {
    src: "/googlecollab.png",
    bg: "#FCE8D5",
    imgClass:
      "h-full w-full scale-[3.3] translate-y-[2%] object-contain mix-blend-multiply brightness-[1.04] contrast-[1.06]",
    boxPath:
      "M6.5 8.5 Q32 6 56 8 Q59 8.5 58.5 12.5 Q58.5 34 59 53.5 Q58.5 57.5 54 58 Q32 59 8.5 58 Q5 57.5 5.5 53 Q5.5 32 5.5 11.5 Q5.5 8.5 6.5 8.5 Z",
    innerPath: "M10.5 54 Q32 55 53.5 54",
  },
  postgresql: {
    src: "/sql.png",
    bg: "#DCE5EE",
    imgClass:
      "h-full w-full scale-[1.38] object-contain brightness-[1.05] contrast-[1.06]",
    boxPath:
      "M7 8.5 Q31.5 6 55.5 8 Q58.5 8.5 58.5 12 Q59 33 58 53.5 Q57.5 58 53 58 Q31.5 59 9 57.5 Q5.5 57 5.5 53 Q5 32 6 11.5 Q6.2 8.5 7 8.5 Z",
    innerPath: "M10.5 10.5 Q32 9 53.5 10.5",
  },
  fastapi: {
    src: "/fastapi.png",
    bg: "#D5ECE9",
    imgClass:
      "h-full w-full scale-[1.72] object-contain mix-blend-multiply brightness-[1.04] contrast-[1.06]",
    boxPath:
      "M7.5 7.5 Q31.5 6 55.5 8 Q58.5 8.5 58.5 12 Q59.5 32.5 58 54 Q57.5 58 53.5 58.5 Q31.5 57.5 9 58 Q5.5 57.5 5.5 53.5 Q5 32 6 11.5 Q6.2 8 7.5 7.5 Z",
    innerPath: "M54.5 12.5 Q55.5 32 54.5 51.5",
  },
};

/**
 * Renders the Next.js comic-ink tile and the user-provided skill illustrations
 * enclosed in distinct hand-drawn colored boxes.
 */
export default function SkillBadgeIcon({ id, label, className }: SkillBadgeIconProps) {
  const imageAsset = IMAGE_SKILL_MAP[id];

  if (imageAsset) {
    return (
      <div className={`relative flex items-center justify-center ${className ?? ""}`}>
        <svg
          viewBox="0 0 64 64"
          fill="none"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          <path
            d={imageAsset.boxPath}
            fill={imageAsset.bg}
            stroke="var(--ink-primary)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d={imageAsset.innerPath}
            stroke="#1C100B"
            strokeOpacity="0.22"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
        </svg>
        <div className="relative z-10 flex h-[80%] w-[80%] items-center justify-center overflow-hidden rounded-[6px] mix-blend-multiply">
          <img
            src={imageAsset.src}
            alt={label ?? id}
            draggable={false}
            className={`select-none ${imageAsset.imgClass}`}
          />
        </div>
      </div>
    );
  }

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M7 8 Q32 6 55.5 8 Q58.5 8.5 58.5 12 Q59 33 58 53.5 Q57.5 58 53.5 58 Q31 59 9 57.5 Q5.5 57 5.5 53 Q5 32 6 11.5 Q6.2 8.2 7 8 Z"
        fill="#111111"
        stroke="var(--ink-primary)"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M10.5 10.5 Q32 9.2 53.5 10.5"
        stroke="#F3EBDF"
        strokeOpacity="0.22"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <circle
        cx="32"
        cy="32"
        r="16.5"
        fill="#111111"
        stroke="#F3EBDF"
        strokeWidth="2.2"
      />
      <path
        d="M24.5 41V23L43 46.5"
        stroke="#F3EBDF"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M39.5 23V34.5"
        stroke="#F3EBDF"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
    </svg>
  );
}
