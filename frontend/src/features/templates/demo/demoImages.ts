/**
 * Real photographs for template demos, chosen per culture group so a Haveli demo shows a mandap, marigolds and
 * diyas, an Imperial Union demo shows red lanterns, and so on. Detail and décor shots only — no real couples.
 *
 * Files live in public/demo-photos/<group>/<scene>.webp. They are freely licensed images from Wikimedia Commons
 * (CC0 / CC BY / CC BY-SA); authors, licences and sources are listed in public/demo-photos/credits.json and shown
 * in the full-screen demo under "Photo credits".
 */

export type CultureGroup = "indian" | "muslim" | "east_asian" | "latin" | "western";

export interface DemoPalette {
  primary: string;
  secondary: string;
  accent: string;
  bg: string;
}

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h.padEnd(6, "0");
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) || 0) as [number, number, number];
}

export function mix(a: string, b: string, t: number): string {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  const c = ca.map((v, i) => Math.round(v + (cb[i] - v) * t));
  return `#${c.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

export type DemoScene = "ceremony" | "rings" | "bouquet" | "sunset" | "table" | "centerpiece" | "flatlay" | "lights";

const CAPTIONS: Record<CultureGroup, Record<DemoScene, string>> = {
  indian: {
    ceremony: "The mandap", rings: "Heirloom gold", bouquet: "Marigold garlands", sunset: "Sunset by the lake",
    table: "The wedding feast", centerpiece: "Diyas for blessings", flatlay: "Mehendi", lights: "Lit up for the sangeet",
  },
  muslim: {
    ceremony: "Under the arches", rings: "The ring", bouquet: "Roses for the bride", sunset: "Golden dunes",
    table: "Gahwa & dates", centerpiece: "Lanterns aglow", flatlay: "Henna night", lights: "Evening light",
  },
  east_asian: {
    ceremony: "Double happiness", rings: "The ring", bouquet: "Spring blossom", sunset: "The garden pagoda",
    table: "Tea ceremony", centerpiece: "Lotus in bloom", flatlay: "Red envelopes", lights: "Red lanterns",
  },
  latin: {
    ceremony: "La iglesia", rings: "Los anillos", bouquet: "Bougainvillea", sunset: "Hacienda arches",
    table: "Botanas", centerpiece: "Cempasúchil", flatlay: "Talavera tiles", lights: "Papel picado",
  },
  western: {
    ceremony: "The aisle", rings: "The rings", bouquet: "Blooms for the day", sunset: "Golden hour",
    table: "Dinner for our guests", centerpiece: "The cake", flatlay: "A toast", lights: "Dancing till late",
  },
};

export const DEMO_SCENES: DemoScene[] = ["ceremony", "rings", "bouquet", "sunset", "table", "centerpiece", "flatlay", "lights"];

export const demoPhotoUrl = (scene: DemoScene, group: CultureGroup) => `/demo-photos/${group}/${scene}.webp`;

export const demoPhotoCaption = (scene: DemoScene, group: CultureGroup) => CAPTIONS[group][scene];
