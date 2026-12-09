import React, { useMemo } from "react";
import { useReducedMotion } from "framer-motion";
import type { TemplateItem } from "@/types/api";
import { mix } from "./demoImages";
import { resolveProfile, TRADITIONS } from "./demoProfiles";

/**
 * Small decorative elements drifting over a template preview — marigolds for a Haveli, lanterns rising for
 * Imperial Union, sakura for Japanese designs, snow for winter ones — so the demo feels alive.
 */

export type AmbientMotif =
  | "marigold"
  | "jasmine"
  | "petal"
  | "sakura"
  | "lantern"
  | "star"
  | "heart"
  | "leaf"
  | "snow"
  | "confetti";

const has = (text: string, words: string[]) => words.some((w) => text.includes(w));

/** Picks the motif that suits a template's culture and style. */
export function ambientMotif(tpl: Pick<TemplateItem, "slug" | "name"> & Partial<TemplateItem>): AmbientMotif {
  const text = [tpl.name, tpl.slug, tpl.style, tpl.color, tpl.state, tpl.category_name, ...(tpl.tags || [])]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  if (has(text, ["winter", "snow", "frost", "christmas", "alpine", "ice"])) return "snow";
  const { tradition } = resolveProfile(tpl as Parameters<typeof resolveProfile>[0]);
  switch (tradition) {
    case "hindu_south":
      return has(text, ["kerala", "kasavu", "jasmine", "mullai", "malli"]) ? "jasmine" : "marigold";
    case "hindu_north":
    case "hindu_bengali":
    case "sikh":
    case "jain":
      return "marigold";
    case "muslim":
      return "star";
    case "chinese":
    case "vietnamese":
      return "lantern";
    case "japanese":
      return "sakura";
    case "buddhist":
      return "petal";
    case "latin":
    case "african":
      return "confetti";
  }
  if (has(text, ["garden", "botanical", "green", "leaf", "olive", "eucalyptus", "sage", "forest", "boho", "rustic", "fern"])) return "leaf";
  if (has(text, ["heart", "love", "romance", "romantic", "valentine"])) return "heart";
  if (has(text, ["fiesta", "party", "carnival", "confetti", "celebration"])) return "confetti";
  if (has(text, ["night", "celestial", "star", "midnight", "galaxy", "gold", "glam", "deco"])) return "star";
  if (has(text, ["sakura", "cherry", "blossom"])) return "sakura";
  return "petal";
}

interface MotifSpec {
  dir: "fall" | "rise" | "twinkle";
  colors: (p: { primary: string; accent: string }) => string[];
  size: [number, number];
  speed: [number, number];
  shape: (color: string, i: number) => React.ReactNode;
}

const petalPath = "M12 2 C18 7 18 15 12 22 C6 15 6 7 12 2 Z";

const SPECS: Record<AmbientMotif, MotifSpec> = {
  marigold: {
    dir: "fall",
    colors: () => ["#F59E0B", "#F97316", "#FBBF24", "#EA580C"],
    size: [9, 16],
    speed: [11, 18],
    shape: (c) => (
      <svg viewBox="0 0 24 24" width="100%" height="100%">
        <path d="M12 3 C16 4 19 8 17 13 C15 18 9 20 6 16 C3 12 6 4 12 3 Z" fill={c} />
        <path d="M10 8 C12 9 13 11 12 14" stroke={mix(c, "#7c2d12", 0.35)} strokeWidth="0.8" fill="none" opacity="0.6" />
      </svg>
    ),
  },
  jasmine: {
    dir: "fall",
    colors: () => ["#FFFFFF", "#FFFDF4", "#FDF6E3"],
    size: [12, 18],
    speed: [12, 19],
    shape: (c) => (
      <svg viewBox="0 0 24 24" width="100%" height="100%" style={{ filter: "drop-shadow(0 1px 1.5px rgba(0,0,0,0.18))" }}>
        {[0, 72, 144, 216, 288].map((a) => (
          <ellipse key={a} cx="12" cy="6.5" rx="3" ry="5" fill={c} transform={`rotate(${a} 12 12)`} />
        ))}
        <circle cx="12" cy="12" r="1.8" fill="#F3D27A" />
      </svg>
    ),
  },
  petal: {
    dir: "fall",
    colors: (p) => [mix(p.primary, "#ffffff", 0.55), mix(p.accent, "#ffffff", 0.35), "#F9D5DC"],
    size: [8, 14],
    speed: [12, 20],
    shape: (c) => (
      <svg viewBox="0 0 24 24" width="100%" height="100%">
        <path d={petalPath} fill={c} opacity="0.9" />
      </svg>
    ),
  },
  sakura: {
    dir: "fall",
    colors: () => ["#F9C6D3", "#F7B2C4", "#FCE1E8"],
    size: [10, 15],
    speed: [12, 19],
    shape: (c) => (
      <svg viewBox="0 0 24 24" width="100%" height="100%">
        <path d="M12 3 C17 5 19 11 15 17 L12 14 L9 17 C5 11 7 5 12 3 Z" fill={c} />
      </svg>
    ),
  },
  lantern: {
    dir: "rise",
    colors: () => ["#D7263D", "#E2483D", "#C81D25"],
    size: [14, 22],
    speed: [18, 28],
    shape: (c) => (
      <svg viewBox="0 0 24 32" width="100%" height="100%" style={{ filter: "drop-shadow(0 0 6px rgba(255,190,80,0.75))" }}>
        <rect x="9" y="1" width="6" height="3" rx="1" fill="#E9B949" />
        <ellipse cx="12" cy="14" rx="9" ry="10" fill={c} />
        <path d="M6 14 h12 M7.5 9 h9 M7.5 19 h9" stroke="#F6C453" strokeWidth="0.8" opacity="0.8" />
        <ellipse cx="12" cy="14" rx="4" ry="6" fill="#FFD27A" opacity="0.45" />
        <rect x="9" y="24" width="6" height="2.5" rx="1" fill="#E9B949" />
        <path d="M12 26.5 v4.5" stroke="#E9B949" strokeWidth="1" />
      </svg>
    ),
  },
  star: {
    dir: "twinkle",
    colors: (p) => ["#F2D27E", mix(p.accent, "#ffffff", 0.3), "#FFF4D6"],
    size: [8, 16],
    speed: [3, 6],
    shape: (c) => (
      <svg viewBox="0 0 24 24" width="100%" height="100%" style={{ filter: `drop-shadow(0 0 4px ${c})` }}>
        <path d="M12 1 C13 9 15 11 23 12 C15 13 13 15 12 23 C11 15 9 13 1 12 C9 11 11 9 12 1 Z" fill={c} />
      </svg>
    ),
  },
  heart: {
    dir: "rise",
    colors: (p) => [mix(p.accent, "#E11D48", 0.4), "#F9A8B8", mix(p.primary, "#ffffff", 0.45)],
    size: [9, 16],
    speed: [14, 22],
    shape: (c) => (
      <svg viewBox="0 0 24 24" width="100%" height="100%">
        <path d="M12 21 C5 15 2 11 2 7.5 A4.5 4.5 0 0 1 12 6 A4.5 4.5 0 0 1 22 7.5 C22 11 19 15 12 21 Z" fill={c} opacity="0.85" />
      </svg>
    ),
  },
  leaf: {
    dir: "fall",
    colors: (p) => ["#7A9A6B", "#94B08A", mix(p.primary, "#9DB58F", 0.5)],
    size: [11, 18],
    speed: [13, 21],
    shape: (c) => (
      <svg viewBox="0 0 24 24" width="100%" height="100%">
        <path d="M4 20 C4 10 10 4 21 3 C20 14 14 20 4 20 Z" fill={c} />
        <path d="M5 19 C9 14 13 10 18 6" stroke={mix(c, "#ffffff", 0.4)} strokeWidth="0.8" fill="none" />
      </svg>
    ),
  },
  snow: {
    dir: "fall",
    colors: () => ["#FFFFFF", "#F1F7FF"],
    size: [4, 9],
    speed: [10, 18],
    shape: (c) => <span className="block h-full w-full rounded-full" style={{ backgroundColor: c, boxShadow: "0 0 4px rgba(255,255,255,0.9)" }} />,
  },
  confetti: {
    dir: "fall",
    colors: (p) => ["#E4007C", "#FFB400", "#00A6A6", "#7B2CBF", p.accent],
    size: [6, 10],
    speed: [9, 15],
    shape: (c, i) => <span className={i % 3 ? "block h-full w-1/2 rounded-[1px]" : "block h-full w-full rounded-full"} style={{ backgroundColor: c }} />,
  },
};

/** Deterministic pseudo-random in [0,1) so particles keep their positions across renders. */
const rand = (i: number, salt: number) => {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

export const AmbientParticles: React.FC<{
  motif: AmbientMotif;
  primary: string;
  accent: string;
  count?: number;
  className?: string;
}> = ({ motif, primary, accent, count = 18, className = "absolute inset-0" }) => {
  const reduce = useReducedMotion();
  const spec = SPECS[motif];
  const items = useMemo(() => {
    const colors = spec.colors({ primary, accent });
    return Array.from({ length: count }, (_, i) => {
      const size = spec.size[0] + rand(i, 1) * (spec.size[1] - spec.size[0]);
      const duration = spec.speed[0] + rand(i, 2) * (spec.speed[1] - spec.speed[0]);
      return {
        left: rand(i, 3) * 100,
        top: rand(i, 7) * 100,
        size,
        duration,
        delay: -rand(i, 4) * duration, // negative: particles are already spread out on first paint
        drift: (rand(i, 5) - 0.5) * 120,
        spin: (rand(i, 6) > 0.5 ? 1 : -1) * (180 + rand(i, 8) * 360),
        sway: 2.5 + rand(i, 9) * 3,
        color: colors[i % colors.length],
        opacity: 0.55 + rand(i, 10) * 0.4,
      };
    });
  }, [spec, primary, accent, count]);

  if (reduce) return null;

  return (
    <div aria-hidden="true" data-testid="ambient-particles" data-motif={motif} className={`pointer-events-none overflow-hidden ${className}`}>
      {items.map((p, i) =>
        spec.dir === "twinkle" ? (
          <span
            key={i}
            className="amb-twinkle absolute block"
            style={{
              left: `${p.left}%`,
              top: `${p.top}%`,
              width: p.size,
              height: p.size,
              animationDuration: `${p.duration}s`,
              animationDelay: `${p.delay}s`,
            }}
          >
            {spec.shape(p.color, i)}
          </span>
        ) : (
          <span
            key={i}
            className={`${spec.dir === "rise" ? "amb-rise" : "amb-fall"} absolute top-0 block`}
            style={
              {
                left: `${p.left}%`,
                width: p.size,
                height: motif === "lantern" ? p.size * 1.35 : p.size,
                opacity: p.opacity,
                animationDuration: `${p.duration}s`,
                animationDelay: `${p.delay}s`,
                "--amb-drift": `${p.drift}px`,
                "--amb-spin": motif === "lantern" || motif === "heart" ? "0deg" : `${p.spin}deg`,
              } as React.CSSProperties
            }
          >
            <span className="amb-sway block h-full w-full" style={{ animationDuration: `${p.sway}s`, animationDelay: `${p.delay}s` }}>
              {spec.shape(p.color, i)}
            </span>
          </span>
        )
      )}
    </div>
  );
};

/** Image group of the template's tradition, used for photo credits. */
export function demoImageGroup(tpl: Parameters<typeof resolveProfile>[0]) {
  return TRADITIONS[resolveProfile(tpl).tradition].imageGroup;
}
