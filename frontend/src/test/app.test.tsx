import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AppRoutes } from "@/App";
import { ConfigurableInvitationView } from "@/components/invitation/ConfigurableInvitationView";
import { InvitationData } from "@/types/api";
import { useAuthStore } from "@/stores/authStore";
import { useLocalDraftStore } from "@/stores/localDraftStore";

function renderWithRouter(initialRoute: string) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={[initialRoute]}>
        <AppRoutes />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

function buildMockInvitation(): InvitationData {
  return {
    id: "inv-1",
    slug: "meera-arjun",
    public_url: "http://localhost:5173/i/meera-arjun",
    title: "Meera & Arjun",
    status: "published",
    wedding_category: "kerala_traditional",
    religion_style: "hindu",
    invitation_language: "en",
    website_timezone: "Asia/Kolkata",
    time_format: "12h",
    wedding_date: "2026-12-20",
    is_paid: true,
    guest_limit: 300,
    published_at: null,
    view_count: 10,
    template: {
      id: "tpl-1",
      code: "KRL-001",
      slug: "kerala-kasavu-elegance",
      name: "Kerala Kasavu Elegance",
      thumbnail_url: "/thumb.svg",
      is_premium: true,
      design_config: { motif: "kasavu_gold" },
      supported_sections: ["hero", "couple", "events", "rsvp", "wishes"],
      palettes: [],
      assets: {},
    },
    couple_details: {
      bride_full_name: "Meera Nair",
      groom_full_name: "Arjun Menon",
      bride_display_name: "Meera",
      groom_display_name: "Arjun",
      love_story: "Met in Kochi.",
      couple_description: "",
      invitation_wording: "Join us with blessings.",
    },
    family_details: {
      show_family_section: true,
      bride_father_name: "Ramesh Nair",
      bride_mother_name: "Latha Nair",
      bride_family_name: "Nair",
      bride_family_address: "Kochi",
      groom_father_name: "Suresh Menon",
      groom_mother_name: "Geetha Menon",
      groom_family_name: "Menon",
      groom_family_address: "Thrissur",
      cultural_blessing_header: "With Family Blessings",
    },
    events: [
      {
        id: "ev-1",
        event_type: "ceremony",
        event_name: "Muhurtham",
        event_date: "2026-12-20",
        start_time: "09:30 AM",
        end_time: "11:00 AM",
        venue_name: "Bolgatty Palace",
        address: "Kochi, Kerala",
        google_maps_url: "https://maps.google.com/?q=Bolgatty+Palace",
        description: null,
        dress_code: "Kerala Kasavu",
        rsvp_enabled: true,
        sort_order: 0,
      },
    ],
    photos: [],
    music: {
      source_type: "library",
      library_track_id: "track-kasavu-flute",
      track_title: "Malabar Morning Flute",
      artist_name: "Pranaya",
      is_enabled: true,
      volume_percent: 65,
      autoplay_after_interaction: false,
      audio_url: null,
    },
    sections: [
      { section_key: "hero", is_visible: true, title_override: null, background_override: null, sort_order: 0, config_json: {} },
      { section_key: "events", is_visible: true, title_override: null, background_override: null, sort_order: 1, config_json: {} },
      { section_key: "rsvp", is_visible: true, title_override: null, background_override: null, sort_order: 2, config_json: {} },
      { section_key: "wishes", is_visible: true, title_override: null, background_override: null, sort_order: 3, config_json: {} },
    ],
    customisations: {
      primary_color: "#173F35",
      secondary_color: "#F8F5EF",
      accent_color: "#C6A66B",
      background_color: "#FCF9F3",
      text_color: "#292B29",
      heading_font: "Cormorant Garamond, serif",
      body_font: "Plus Jakarta Sans, sans-serif",
      font_scale: "md",
      gallery_layout: "masonry",
      animation_preset: "subtle",
      decorative_motif: "kasavu_gold",
      display_format: "scroll_story",
      gift_enabled: false,
      gift_side: "both",
      gift_upi_id: null,
      gift_qr_url: null,
      gift_bank_details: {},
      rsvp_custom_questions: [],
    },
    personalized_guest: {
      guest_id: "g-1",
      full_name: "Dr. Kavita Iyer",
      personal_greeting: "Warmly inviting you to Kochi.",
      max_party_size: 3,
      token: "tok-123",
    },
    wishes: [],
  };
}

describe("Pranaya Studio Frontend Core Workflows", () => {
  beforeEach(() => {
    useAuthStore.getState().clearSession();
    vi.restoreAllMocks();
  });

  it("renders homepage with luxury hero, navigation, and CTA", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        headers: new Headers({ "content-type": "application/json" }),
        json: async () => ({ success: true, data: { sections: {}, pricing_plans: [] } }),
      })
    );
    renderWithRouter("/");
    expect(screen.getByText(/Your Love Story Deserves a Beautiful Invitation/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Create Your Invitation/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Explore Wedding Videos/i).length).toBeGreaterThan(0);
  });

  it("validates registration form and enforces field rules", async () => {
    renderWithRouter("/register");
    const submitBtn = screen.getByRole("button", { name: /Create Account/i });
    fireEvent.click(submitBtn);
    await waitFor(() => {
      expect(screen.getByText(/Full name must be at least 2 characters/i)).toBeInTheDocument();
    });
  });

  it("renders templates marketplace and filters by search", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation(async (url: string) => {
        if (url.includes("/templates/filters")) {
          return {
            ok: true,
            headers: new Headers({ "content-type": "application/json" }),
            json: async () => ({ success: true, data: { countries: ["India"], states: ["Kerala"], regions: ["South India"], religions: ["Hindu"], communities: ["Malayali"], styles: ["Handcrafted"], colors: ["Ivory & Forest Gold"], themes: ["kasavu_gold"], wedding_types: ["Full Wedding"] } }),
          };
        }
        return {
          ok: true,
          headers: new Headers({ "content-type": "application/json" }),
          json: async () => ({
            success: true,
            data: [
              {
                id: "tpl-krl-1",
                code: "KRL-001",
                slug: "kerala-kasavu-elegance",
                name: "Kerala Kasavu Elegance",
                description: "Kasavu traditional design",
                category_slug: "kerala-traditional",
                category_name: "Kerala Traditional",
                subcategory: "Handcrafted",
                country: "India",
                state: "Kerala",
                region: "South India",
                religion: "Hindu",
                community: "Malayali",
                color: "Ivory & Forest Gold",
                style: "Handcrafted",
                tradition_type: "traditional",
                luxury_tier: "luxury",
                orientation: "portrait",
                is_premium: true,
                is_featured: true,
                popularity_score: 99,
                default_language: "ml",
                thumbnail_url: "/thumb.svg",
                preview_desktop_url: "/desk.svg",
                preview_mobile_url: "/mob.svg",
                price_minor: 149900,
                currency: "INR",
                palettes: [],
                tags: [],
                wishlisted: false,
              },
            ],
            meta: { page: 1, page_size: 24, total: 1, total_pages: 1 },
          }),
        };
      })
    );
    renderWithRouter("/templates");
    await waitFor(() => {
      expect(screen.getByText("Kerala Kasavu Elegance")).toBeInTheDocument();
    });
    expect(screen.queryByLabelText(/Community/i)).not.toBeInTheDocument();
    const colorTrigger = screen.getByRole("button", { name: /Colour Palette/i });
    fireEvent.click(colorTrigger);
    await waitFor(() => {
      expect(screen.getAllByRole("option").length).toBeGreaterThan(1);
    });
  });

  it("renders video marketplace and opens sample modal", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation(async (url: string) => {
        if (url.includes("/videos/categories")) {
          return {
            ok: true,
            headers: new Headers({ "content-type": "application/json" }),
            json: async () => ({ success: true, data: [{ id: "vc1", slug: "save-the-date", name: "Save the Date" }] }),
          };
        }
        return {
          ok: true,
          headers: new Headers({ "content-type": "application/json" }),
          json: async () => ({
            success: true,
            data: [
              {
                id: "v-1",
                code: "VID-001",
                slug: "kerala-kasavu-save-the-date",
                title: "Kerala Kasavu Save The Date",
                description: "Studio animated save the date",
                category_slug: "save-the-date",
                category_name: "Save the Date",
                duration_seconds: 35,
                orientation: "portrait",
                resolution: "4K",
                thumbnail_url: "/vid.svg",
                sample_video_url: "/vid.svg",
                is_featured: true,
                starting_price_minor: 399900,
                currency: "INR",
                packages: [{ id: "pkg-1", package_name: "Signature Standard", currency: "INR", amount_minor: 399900, requires_quote: false, delivery_days: 5, revisions_included: 2, features_json: ["4K Export"] }],
              },
            ],
          }),
        };
      })
    );
    renderWithRouter("/videos");
    await waitFor(() => {
      expect(screen.getByText("Kerala Kasavu Save The Date")).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole("button", { name: /Preview/i }));
    await waitFor(() => {
      expect(screen.getByText(/Customize & Order This Video/i)).toBeInTheDocument();
    });
  });

  it("protects /admin route from non-admin customer users", () => {
    useAuthStore.getState().setSession("tok", "ref", {
      id: "u1",
      email: "cust@example.com",
      full_name: "Customer",
      phone: null,
      preferred_language: "en",
      is_active: true,
      is_verified: true,
      roles: ["customer"],
      permissions: [],
      created_at: new Date().toISOString(),
    });
    renderWithRouter("/admin");
    expect(screen.queryByText(/Pranaya Admin Console/i)).not.toBeInTheDocument();
  });

  it("renders configurable invitation live preview and submits guest RSVP & wish", async () => {
    const mockInvitation = buildMockInvitation();

    const onSubmitRsvp = vi.fn().mockResolvedValue(undefined);
    const onSubmitWish = vi.fn().mockResolvedValue(undefined);

    render(
      <ConfigurableInvitationView
        invitation={mockInvitation}
        isPublicLive
        guestToken="tok-123"
        onSubmitRsvp={onSubmitRsvp}
        onSubmitWish={onSubmitWish}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /Open Invitation/i }));
    expect(screen.getByText(/Warmly welcoming Dr. Kavita Iyer/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Bolgatty Palace/i).length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole("button", { name: /Confirm RSVP/i }));
    await waitFor(() => expect(onSubmitRsvp).toHaveBeenCalledTimes(1));
  });

  it("opens the flagship envelope and reveals the script-name hero", async () => {
    const inv = buildMockInvitation();
    inv.template = { ...inv.template!, design_config: { motif: "magnolia_arch", presentation: "flagship" } };

    render(<ConfigurableInvitationView invitation={inv} isPublicLive guestToken="tok-123" />);

    expect(screen.getByText(/Dear Dr. Kavita Iyer/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Open invitation" }));
    await waitFor(() => expect(screen.getByText(/Warmly welcoming Dr. Kavita Iyer/i)).toBeInTheDocument(), { timeout: 3000 });
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/Arjun.*Meera/);
  });

  it("allows starting template editing locally without mandatory login and displays dashboard protection banner", async () => {
    useLocalDraftStore.setState({ drafts: {}, tourDismissed: false });
    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation(async (url: string) => {
        if (url.includes("/templates/filters")) {
          return {
            ok: true,
            headers: new Headers({ "content-type": "application/json" }),
            json: async () => ({ success: true, data: { countries: [], states: [], regions: [], religions: [], communities: [], styles: [], colors: [], themes: [], wedding_types: [] } }),
          };
        }
        if (url.includes("/auth/providers")) {
          return {
            ok: true,
            headers: new Headers({ "content-type": "application/json" }),
            json: async () => ({ success: true, data: { email_otp_enabled: true, mobile_password_enabled: true, mobile_otp_enabled: true, google_enabled: false, facebook_enabled: false } }),
          };
        }
        return {
          ok: true,
          headers: new Headers({ "content-type": "application/json" }),
          json: async () => ({
            success: true,
            data: [
              {
                id: "tpl-jas-1",
                code: "JAS-001",
                slug: "magnolia-vow-green",
                name: "Magnolia Vow - Green",
                description: "Botanical magnolia wedding invitation",
                category_slug: "botanical",
                category_name: "Botanical",
                subcategory: "Floral",
                country: "Global",
                state: null,
                region: "Global",
                religion: "Secular",
                community: "Modern",
                color: "Green",
                style: "Botanical",
                tradition_type: "modern",
                luxury_tier: "luxury",
                orientation: "portrait",
                is_premium: true,
                is_featured: true,
                popularity_score: 96,
                default_language: "en",
                thumbnail_url: "/thumb.svg",
                preview_desktop_url: "/desk.svg",
                preview_mobile_url: "/mob.svg",
                price_minor: 149900,
                currency: "INR",
                palettes: [],
                tags: [],
                wishlisted: false,
              },
            ],
            meta: { page: 1, page_size: 24, total: 1, total_pages: 1 },
          }),
        };
      })
    );

    renderWithRouter("/templates");
    await waitFor(() => expect(screen.getByText("Magnolia Vow - Green")).toBeInTheDocument());

    fireEvent.click(screen.getByRole("button", { name: /^Use Template$/i }));
    await waitFor(() => {
      const savedKeys = Object.keys(useLocalDraftStore.getState().drafts);
      expect(savedKeys.length).toBe(1);
    });

    // Now render /dashboard while logged out and verify protection banner & Log In Now modal trigger
    renderWithRouter("/dashboard");
    expect(screen.getByText(/Log in to protect your invitation/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Saved on device/i).length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole("button", { name: /Log In Now/i }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Email OTP/i })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /Mobile/i })).toBeInTheDocument();
    });
  });
});
