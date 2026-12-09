import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { safeStorage } from "@/stores/authStore";
import { apiRequest } from "@/services/apiClient";
import { InvitationData, TemplateItem } from "@/types/api";

export interface GiftMethodItem {
  id: string;
  method: string;
  for_who: string;
  title_label: string;
  handle_or_account: string;
  bank_name?: string;
  account_holder?: string;
  routing_number?: string;
  sort_code?: string;
  bsb?: string;
  iban?: string;
  swift_bic?: string;
  country?: string;
  hide_qr?: boolean;
  qr_image_data?: string;
}

export interface ScheduleEntry {
  id: string;
  time: string;
  event: string;
}

export const DEFAULT_SCHEDULE_ENTRIES: ScheduleEntry[] = [
  { id: "sch-1", time: "17:30", event: "Welcome" },
  { id: "sch-2", time: "18:30", event: "Reception" },
  { id: "sch-3", time: "18:45", event: "Toasts & Cake" },
  { id: "sch-4", time: "19:00", event: "Main Course" },
  { id: "sch-5", time: "21:00", event: "Farewell" },
];

export function createDefaultInvitationDraft(tpl: TemplateItem, localId?: string): InvitationData {
  const defaultPal = tpl.palettes?.find((p) => p.is_default) || tpl.palettes?.[0];
  return {
    id: localId || `local-${crypto.randomUUID ? crypto.randomUUID() : Date.now()}`,
    slug: `${tpl.slug}-draft`,
    public_url: "",
    title: `${tpl.name} Draft`,
    status: "draft",
    wedding_category: tpl.tradition_type === "modern" ? "western" : "indian_traditional",
    religion_style: tpl.religion?.toLowerCase() || "hindu",
    invitation_language: tpl.default_language || "en",
    website_timezone: "Asia/Kolkata",
    time_format: "24h",
    wedding_date: "2027-01-16",
    is_paid: !tpl.is_premium,
    is_trial: false,
    guest_limit: 200,
    published_at: null,
    view_count: 0,
    template: {
      id: tpl.id,
      code: tpl.code,
      slug: tpl.slug,
      name: tpl.name,
      thumbnail_url: tpl.thumbnail_url,
      is_premium: tpl.is_premium,
      design_config: tpl.design_config || {},
      supported_sections: tpl.supported_sections || [],
      palettes: tpl.palettes || [],
      assets: Object.fromEntries((tpl.assets || []).map((a) => [a.asset_type, a.public_url])),
    },
    couple_details: {
      bride_full_name: "",
      groom_full_name: "",
      bride_display_name: "",
      groom_display_name: "",
      love_story: "",
      couple_description: "",
      invitation_wording: "WE JOYFULLY ANNOUNCE\nTHE WEDDING OF OUR CHILDREN",
    },
    family_details: {
      show_family_section: true,
      bride_father_name: "",
      bride_mother_name: "",
      bride_family_name: "",
      bride_family_address: "",
      groom_father_name: "",
      groom_mother_name: "",
      groom_family_name: "",
      groom_family_address: "",
      cultural_blessing_header: "WELCOME TO OUR WEDDING",
    },
    events: [
      {
        id: "ceremony-1",
        event_type: "ceremony",
        event_name: "WEDDING CEREMONY AT\nFAMILY HOME",
        event_date: "2027-01-16",
        start_time: "09:00",
        end_time: "",
        venue_name: "Family Home",
        address: "",
        google_maps_url: "",
        description: "",
        dress_code: "",
        rsvp_enabled: true,
        sort_order: 0,
      },
    ],
    photos: [],
    music: {
      source_type: "none",
      library_track_id: null,
      track_title: null,
      artist_name: null,
      is_enabled: false,
      volume_percent: 65,
      autoplay_after_interaction: true,
      music_start_sec: 0,
      music_end_sec: null,
      audio_url: null,
    },
    sections: [
      { section_key: "hero", is_visible: true, title_override: null, background_override: null, sort_order: 0, config_json: {} },
      { section_key: "couple", is_visible: true, title_override: null, background_override: null, sort_order: 1, config_json: {} },
      { section_key: "family", is_visible: true, title_override: null, background_override: null, sort_order: 2, config_json: {} },
      { section_key: "story", is_visible: true, title_override: null, background_override: null, sort_order: 3, config_json: {} },
      { section_key: "events", is_visible: true, title_override: null, background_override: null, sort_order: 4, config_json: {} },
      { section_key: "gallery", is_visible: true, title_override: null, background_override: null, sort_order: 5, config_json: {} },
      { section_key: "countdown", is_visible: true, title_override: null, background_override: null, sort_order: 6, config_json: {} },
      { section_key: "maps", is_visible: true, title_override: null, background_override: null, sort_order: 7, config_json: {} },
      { section_key: "rsvp", is_visible: true, title_override: null, background_override: null, sort_order: 8, config_json: {} },
      { section_key: "dress_code", is_visible: false, title_override: null, background_override: null, sort_order: 9, config_json: {} },
      { section_key: "schedule", is_visible: false, title_override: null, background_override: null, sort_order: 10, config_json: {} },
      { section_key: "wishes", is_visible: true, title_override: null, background_override: null, sort_order: 11, config_json: {} },
      { section_key: "gift", is_visible: true, title_override: null, background_override: null, sort_order: 12, config_json: {} },
      { section_key: "thank_you", is_visible: true, title_override: null, background_override: null, sort_order: 13, config_json: {} },
      { section_key: "music", is_visible: true, title_override: null, background_override: null, sort_order: 14, config_json: {} },
    ],
    customisations: {
      primary_color: defaultPal?.primary_hex || "#1E4635",
      secondary_color: defaultPal?.secondary_hex || "#F8F5EF",
      accent_color: defaultPal?.accent_hex || "#C6A66B",
      background_color: defaultPal?.background_hex || "#FCF9F3",
      text_color: defaultPal?.text_hex || "#292B29",
      heading_font: tpl.design_config?.heading_font || "Cormorant Garamond, serif",
      body_font: tpl.design_config?.body_font || "Plus Jakarta Sans, sans-serif",
      font_scale: "md",
      gallery_layout: "grid",
      animation_preset: "subtle",
      decorative_motif: tpl.design_config?.motif || "magnolia_arch",
      display_format: "scroll_story",
      gift_enabled: true,
      gift_side: "both",
      gift_upi_id: "",
      gift_qr_url: null,
      gift_bank_details: {},
      rsvp_custom_questions: [],
      custom_styles: {
        opening_words_mode: "default",
        opening_words: "WELCOME TO OUR WEDDING",
        groom_birth_order: "Groom",
        bride_birth_order: "Bride",
        display_order: "groom_first",
        groom_parent_title: "Mr. & Mrs.",
        bride_parent_title: "Mr. & Mrs.",
        ceremony_heading: "CEREMONY INFO",
        reception_preset: "wedding_reception",
        reception_heading: "RECEPTION INFO",
        reception_date: "2027-01-16",
        reception_time: "17:30",
        welcome_reception_times_enabled: false,
        welcome_time: "17:30",
        party_time: "18:30",
        show_countdown: true,
        venue_heading: "Wedding Reception Venue",
        venue_address: "",
        show_map: true,
        map_override: "",
        rsvp_display_style: "button",
        rsvp_limit_mode: "guest_chooses",
        rsvp_max_people: 2,
        dress_code_heading: "DRESS CODE",
        dress_code_description: "Party Attire",
        dress_code_colors: ["#173F35", "#F8F5EF", "#C6A66B"],
        schedule_heading: "WEDDING DAY SCHEDULE",
        schedule_items: DEFAULT_SCHEDULE_ENTRIES,
        gift_box_title: "Gift Box",
        gift_display_mode: "gift_box",
        gift_methods: [],
        thank_you_message: "Your presence would be the greatest gift we could receive!",
        envelope_greeting: "Cordially Invites",
        share_preview_mode: "envelope",
        share_preview_photo_url: "",
        card_languages: ["en"],
        hero_photo_url: "",
      },
    },
  };
}

interface LocalDraftState {
  drafts: Record<string, InvitationData>;
  tourDismissed: boolean;
  upsertDraft: (draft: InvitationData) => void;
  deleteDraft: (id: string) => void;
  dismissTour: () => void;
  syncAllToCloud: () => Promise<string | null>;
}

export const useLocalDraftStore = create<LocalDraftState>()(
  persist(
    (set, get) => ({
      drafts: {},
      tourDismissed: false,
      upsertDraft: (draft) =>
        set((state) => ({
          drafts: { ...state.drafts, [draft.id]: draft },
        })),
      deleteDraft: (id) =>
        set((state) => {
          const next = { ...state.drafts };
          delete next[id];
          return { drafts: next };
        }),
      dismissTour: () => set({ tourDismissed: true }),
      syncAllToCloud: async () => {
        const list = Object.values(get().drafts);
        let lastCreatedId: string | null = null;
        for (const d of list) {
          try {
            const res = await apiRequest<InvitationData>("/invitations/import-local-draft", {
              method: "POST",
              body: JSON.stringify({
                template_slug_or_id: d.template?.slug || d.template?.id || "magnolia-vow-green",
                title: d.title || "My Wedding Invitation",
                wedding_category: d.wedding_category,
                religion_style: d.religion_style,
                invitation_language: d.invitation_language,
                website_timezone: d.website_timezone,
                time_format: d.time_format,
                wedding_date: d.wedding_date || null,
                couple_details: d.couple_details,
                family_details: d.family_details,
                events: d.events.map((e, idx) => ({
                  event_type: e.event_type,
                  event_name: e.event_name,
                  event_date: e.event_date || null,
                  start_time: e.start_time,
                  end_time: e.end_time,
                  venue_name: e.venue_name,
                  address: e.address,
                  google_maps_url: e.google_maps_url,
                  description: e.description,
                  dress_code: e.dress_code,
                  rsvp_enabled: e.rsvp_enabled,
                  sort_order: idx,
                })),
                music: d.music,
                customisations: d.customisations,
                sections: d.sections,
              }),
            });
            lastCreatedId = res.data.id;
            get().deleteDraft(d.id);
          } catch {
            // Keep draft locally if sync fails so user never loses work
          }
        }
        return lastCreatedId;
      },
    }),
    {
      name: "pranaya-local-drafts",
      storage: createJSONStorage(() => safeStorage),
    }
  )
);
