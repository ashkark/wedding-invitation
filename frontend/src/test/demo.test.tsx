import React from "react";
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TemplatePreviewButton, TemplateQuickViewTrigger } from "@/features/templates/demo/TemplateDemo";
import type { TemplateItem } from "@/types/api";
import { buildDemoInvitation } from "@/features/templates/demo/demoInvitation";
import { LOCALES, resolveProfile } from "@/features/templates/demo/demoProfiles";
import { ambientMotif } from "@/features/templates/demo/AmbientParticles";

function tpl(over: Partial<TemplateItem>): TemplateItem {
  return {
    id: "t1", code: "X-1", slug: "sample", name: "Sample", description: "", category_slug: "c", category_name: "C",
    subcategory: null, country: "International", state: null, region: null, religion: "Secular", community: null,
    color: null, style: null, tradition_type: "traditional", luxury_tier: "luxury", orientation: "portrait",
    is_premium: true, is_featured: false, popularity_score: 1, default_language: "en", thumbnail_url: "",
    preview_desktop_url: "", preview_mobile_url: "", price_minor: 0, currency: "INR", wishlisted: false, tags: [],
    palettes: [{ id: "p", name: "p", primary_hex: "#1E4635", secondary_hex: "#F8F5EF", accent_hex: "#C6A66B", background_hex: "#FCF9F3", text_hex: "#292B29", is_default: true } as any],
    design_config: {}, assets: [],
    ...over,
  } as TemplateItem;
}

const asText = (o: unknown) => JSON.stringify(o);

describe("template demo content", () => {
  it("gives a Kerala Hindu template Kerala names, a Muhurtham and Indian imagery", () => {
    const t = tpl({ slug: "kerala-kasavu-elegance", name: "Kerala Kasavu Elegance", country: "India", state: "Kerala", region: "South India", religion: "Hindu" });
    expect(resolveProfile(t)).toEqual({ tradition: "hindu_south", locale: "kerala" });
    const demo = buildDemoInvitation(t, new Date("2026-12-09"));
    expect(LOCALES.kerala.grooms).toContain(demo.couple_details.groom_display_name);
    expect(LOCALES.kerala.brides).toContain(demo.couple_details.bride_display_name);
    expect(demo.events.map((e) => e.event_name)).toContain("Muhurtham");
    const text = asText(demo);
    expect(text).not.toMatch(/Holy Matrimony|Nikah|church|Tea Ceremony/i);
    expect(demo.customisations.custom_styles?.gift_methods[0].method).toBe("UPI");
    expect(demo.photos[5].url).toBe("/demo-photos/indian/centerpiece.webp"); // diyas, not church candles
    expect(ambientMotif(t)).toBe("jasmine");
  });

  it("gives Muslim, Sikh, Christian, Chinese and Mexican templates their own ceremonies", () => {
    const cases: [Partial<TemplateItem>, string][] = [
      [{ slug: "noor-palace-blue", name: "Noor Palace - Blue", country: "UAE", region: "Middle East", religion: "Muslim", style: "Arabic" }, "Nikah"],
      [{ slug: "sikh-anand-karaj", name: "Sikh Anand Karaj", country: "India", state: "Punjab", region: "North India", religion: "Sikh" }, "Anand Karaj"],
      [{ slug: "malabar-syrian-christian-gold", name: "Malabar Syrian Christian Gold", country: "India", state: "Kerala", region: "South India", religion: "Christian" }, "Holy Matrimony"],
      [{ slug: "imperial-union-red", name: "Imperial Union - Red", region: "Asia", style: "Dragon Phoenix" }, "Tea Ceremony"],
      [{ slug: "casa-colonial-yellow", name: "Casa Colonial - Yellow", country: "Mexico", region: "North America", style: "Floral" }, "Ceremonia Religiosa"],
    ];
    for (const [over, ceremony] of cases) {
      const demo = buildDemoInvitation(tpl(over), new Date("2026-12-09"));
      expect(demo.events.map((e) => e.event_name)).toContain(ceremony);
    }
    const sikh = buildDemoInvitation(tpl(cases[1][0]), new Date("2026-12-09"));
    expect(sikh.couple_details.bride_full_name).toMatch(/Kaur$/);
  });

  it("matches the falling or rising elements to the template", () => {
    expect(ambientMotif(tpl({ slug: "haveli-gold", name: "Haveli - Gold", country: "India", state: "Rajasthan", religion: "Hindu" }))).toBe("marigold");
    expect(ambientMotif(tpl({ slug: "imperial-union-red", name: "Imperial Union - Red", region: "Asia", style: "Dragon Phoenix" }))).toBe("lantern");
    expect(ambientMotif(tpl({ slug: "noor-palace-blue", name: "Noor Palace - Blue", country: "UAE", region: "Middle East", religion: "Muslim" }))).toBe("star");
    expect(ambientMotif(tpl({ slug: "casa-colonial-yellow", name: "Casa Colonial - Yellow", country: "Mexico" }))).toBe("confetti");
    expect(ambientMotif(tpl({ slug: "frost-vow-white", name: "Frost Vow - White" }))).toBe("snow");
  });

  it("shows the couple and date from the template card in every view", () => {
    const t = tpl({ slug: "kanchipuram-gold", name: "Kanchipuram Gold", country: "India", state: "Tamil Nadu", religion: "Hindu" });
    t.design_config = { ...t.design_config, sample: { bride: "Janani", groom: "Karthikeyan", date: "2027-09-11" } };
    const demo = buildDemoInvitation(t, new Date("2026-12-09"));
    expect(demo.couple_details.bride_display_name).toBe("Janani");
    expect(demo.couple_details.groom_display_name).toBe("Karthikeyan");
    expect(demo.wedding_date).toBe("2027-09-11");
    expect(demo.customisations.custom_styles?.display_order).toBe("bride_first"); // "Janani & Karthikeyan", as on the card
    // Once the card's date has passed, the same day next year keeps the countdown running.
    expect(buildDemoInvitation(t, new Date("2027-10-01")).wedding_date).toBe("2028-09-11");
  });

  it("varies the couple between templates of the same culture and keeps the wedding in the future", () => {
    const a = buildDemoInvitation(tpl({ slug: "magnolia-vow-green", name: "Magnolia Vow - Green" }), new Date("2026-12-09"));
    const b = buildDemoInvitation(tpl({ slug: "conservatory-pink", name: "Conservatory - Pink" }), new Date("2026-12-09"));
    expect(`${a.couple_details.groom_display_name}${a.couple_details.bride_display_name}`).not.toBe(
      `${b.couple_details.groom_display_name}${b.couple_details.bride_display_name}`
    );
    expect(a.wedding_date! > "2026-12-09").toBe(true);
    expect(a.photos).toHaveLength(8);
  });
});

describe("template preview button", () => {
  it("opens the demo full screen over the current page and closes with Escape", async () => {
    const template = tpl({ slug: "noor-palace-blue", name: "Noor Palace - Blue", country: "UAE", region: "Middle East", religion: "Muslim", style: "Arabic" });
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        headers: new Headers({ "content-type": "application/json" }),
        json: async () => ({ success: true, data: template }),
      })
    );
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter>
          <p>Marketplace page</p>
          <TemplatePreviewButton slug={template.slug} name={template.name} />
        </MemoryRouter>
      </QueryClientProvider>
    );

    fireEvent.click(screen.getByRole("button", { name: "Preview Noor Palace - Blue demo" }));
    const overlay = await screen.findByTestId("fullscreen-demo");
    expect(overlay).toHaveClass("fixed", "inset-0");
    expect(screen.getByText("Marketplace page")).toBeInTheDocument(); // same page underneath, no navigation
    await waitFor(() => expect(overlay).toHaveTextContent(/Assalamu Alaikum/));
    expect(document.body.style.overflow).toBe("hidden");
    expect(overlay.querySelector('[data-motif="star"]')).not.toBeNull(); // twinkling stars for a Nikah template

    fireEvent.keyDown(window, { key: "Escape" });
    await waitFor(() => expect(screen.queryByTestId("fullscreen-demo")).not.toBeInTheDocument());
    expect(document.body.style.overflow).toBe("");
    vi.unstubAllGlobals();
  });

  it("opens the template popup on the same page, then Preview swaps it for the full-screen view", async () => {
    const template = tpl({ slug: "haveli-gold", name: "Haveli - Gold", country: "India", state: "Rajasthan", religion: "Hindu" });
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        headers: new Headers({ "content-type": "application/json" }),
        json: async () => ({ success: true, data: template }),
      })
    );
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter>
          <TemplateQuickViewTrigger slug={template.slug} name={template.name}>Haveli card</TemplateQuickViewTrigger>
        </MemoryRouter>
      </QueryClientProvider>
    );
    fireEvent.click(screen.getByRole("button", { name: "Quick view Haveli - Gold" }));
    expect(await screen.findByTestId("template-quick-view")).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Mobile view" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tab", { name: "Tablet view" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Desktop view" })).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /^Back$|^Close$/ }).length).toBeGreaterThan(0);

    fireEvent.click(screen.getAllByRole("button", { name: /^Preview$/ })[0]);
    expect(await screen.findByTestId("fullscreen-demo")).toBeInTheDocument();
    expect(screen.queryByTestId("template-quick-view")).not.toBeInTheDocument(); // popup closed, not stacked

    fireEvent.keyDown(window, { key: "Escape" });
    await waitFor(() => expect(screen.queryByTestId("fullscreen-demo")).not.toBeInTheDocument());
    expect(screen.queryByTestId("template-quick-view")).not.toBeInTheDocument(); // back to the page
    vi.unstubAllGlobals();
  });
});
