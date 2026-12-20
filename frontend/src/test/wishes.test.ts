import { describe, expect, it } from "vitest";
import { LANGUAGE_OPTIONS } from "@/utils/i18n";
import { suggestWishes, WISH_CATEGORIES, wishCategoryLabel } from "@/components/invitation/wishSuggestions";

describe("wish suggestions", () => {
  it("gives each category its own wishes", () => {
    const seen = new Set<string>();
    for (const c of WISH_CATEGORIES) {
      const list = suggestWishes(c, "en", "Meera & Arjun");
      expect(list.length).toBeGreaterThanOrEqual(3);
      list.forEach((w) => {
        expect(seen.has(w)).toBe(false); // no wish repeats across categories
        seen.add(w);
      });
    }
  });

  it("covers every invitation language in its own script, with the couple's names filled in", () => {
    const scripts: Record<string, RegExp> = {
      hi: /[\u0900-\u097F]/, ml: /[\u0D00-\u0D7F]/, ta: /[\u0B80-\u0BFF]/, te: /[\u0C00-\u0C7F]/,
      kn: /[\u0C80-\u0CFF]/, ar: /[\u0600-\u06FF]/, ur: /[\u0600-\u06FF]/, en: /[A-Za-z]/,
    };
    for (const { code } of LANGUAGE_OPTIONS) {
      for (const c of WISH_CATEGORIES) {
        const list = suggestWishes(c, code, "Meera & Arjun");
        expect(list.length).toBe(3);
        list.forEach((w) => expect(w).toMatch(scripts[code]));
        expect(wishCategoryLabel(c, code)).toBeTruthy();
      }
      expect(suggestWishes("short", code, "Meera & Arjun").join(" ")).toContain("Meera & Arjun");
    }
  });

  it("falls back to English for a language without suggestions", () => {
    expect(suggestWishes("warm", "xx", "A & B")).toEqual(suggestWishes("warm", "en", "A & B"));
  });
});
