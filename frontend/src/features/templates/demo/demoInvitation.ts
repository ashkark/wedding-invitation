import type { InvitationData, TemplateItem } from "@/types/api";
import { createDefaultInvitationDraft } from "@/stores/localDraftStore";
import { DEMO_SCENES, demoPhotoCaption, demoPhotoUrl, mix } from "./demoImages";
import { hash, LOCALES, resolveProfile, TRADITIONS } from "./demoProfiles";

function pick<T>(list: T[], seed: number, salt = 0): T {
  return list[(seed + salt * 7) % list.length];
}

function isoDate(base: Date, offsetDays: number): string {
  const d = new Date(base.getTime() + offsetDays * 86400000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/**
 * The card's sample date. If it has already passed, the same day in a later year keeps the countdown meaningful.
 * Templates without one get a date about five months out.
 */
function sampleWeddingDay(iso: string | undefined, today: Date, seed: number): Date {
  const m = iso?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return new Date(today.getTime() + (150 + (seed % 40)) * 86400000);
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  while (d < today) d.setFullYear(d.getFullYear() + 1);
  return d;
}

/** A fully filled sample invitation for a template, in the culture and colours the template is designed for. */
export function buildDemoInvitation(tpl: TemplateItem, today: Date = new Date()): InvitationData {
  const base = createDefaultInvitationDraft(tpl, `demo-${tpl.slug}`);
  const { tradition: tKey, locale: lKey } = resolveProfile(tpl);
  const tr = TRADITIONS[tKey];
  const lo = LOCALES[lKey];
  const seed = hash(tpl.slug);

  // The couple and date drawn on the template's card (design_config.sample) are the ones every view shows.
  const sample = tpl.design_config?.sample as { bride?: string; groom?: string; date?: string } | undefined;
  const groom = sample?.groom || pick(lo.grooms, seed);
  const bride = sample?.bride || pick(lo.brides, seed, 1);
  const gFam = pick(lo.groomSurnames, seed, 2);
  const bFam = pick(lo.brideSurnames, seed, 3);
  const full = (given: string, fam: string) => (lo.nameOrder === "family-given" ? `${fam} ${given}` : `${given} ${fam}`);
  const parent = (given: string, fam: string) => (lo.parentsIncludeSurname ? given : full(given, fam));
  const ceremonyVenue = pick(lo.ceremonyVenues, seed, 4);
  const receptionVenue = pick(lo.receptionVenues, seed, 5);
  const venueFor = (v: "ceremony" | "reception") => (v === "ceremony" ? ceremonyVenue : receptionVenue);

  const weddingDay = sampleWeddingDay(sample?.date, today, seed);
  const weddingDate = isoDate(weddingDay, 0);

  const cust = base.customisations;
  const palette = {
    primary: cust.primary_color || "#1E4635",
    secondary: cust.secondary_color || "#F8F5EF",
    accent: cust.accent_color || "#C6A66B",
    bg: cust.background_color || "#FCF9F3",
  };

  const events = tr.events.map((e, i) => {
    const [vName, ...rest] = venueFor(e.venue).split(", ");
    const address = rest.join(", ") || vName;
    return {
      id: `demo-ev-${i}`,
      event_type: e.type,
      event_name: e.name,
      event_date: isoDate(weddingDay, e.offsetDays),
      start_time: e.start,
      end_time: e.end,
      venue_name: vName,
      address: `${vName}, ${address}`,
      google_maps_url: `https://maps.google.com/?q=${encodeURIComponent(`${vName}, ${address}`)}`,
      description: null,
      dress_code: e.dress || null,
      rsvp_enabled: true,
      sort_order: i,
    };
  });
  const reception = tr.events.find((e) => e.venue === "reception" && e.offsetDays >= 0) || tr.events[tr.events.length - 1];

  const wishes = lo.guests.map(([sender, rel], i) => ({
    id: `demo-wish-${i}`,
    sender_name: sender,
    relationship_label: rel,
    message: tr.wishes[i % tr.wishes.length],
    created_at: isoDate(today, -i - 1),
  }));

  const giftMethods = lo.gifts.map((g, i) => ({
    id: `demo-gift-${i}`,
    method: g.method,
    for_who: i % 2 ? "Bride" : "Groom",
    title_label: g.label,
    handle_or_account: g.handle(groom.split(" ")[0], bride.split(" ")[0]),
    bank_name: g.bank,
  }));

  const sections = base.sections.map((s) => ({ ...s, is_visible: true }));

  return {
    ...base,
    title: `${groom} & ${bride}`,
    slug: `demo-${tpl.slug}`,
    status: "published",
    is_paid: true,
    wedding_date: weddingDate,
    couple_details: {
      ...base.couple_details,
      groom_full_name: full(groom, gFam),
      bride_full_name: full(bride, bFam),
      groom_display_name: groom,
      bride_display_name: bride,
      love_story: tr.story,
      invitation_wording: tr.announcement,
    },
    family_details: {
      ...base.family_details,
      show_family_section: true,
      groom_father_name: parent(pick(lo.fathers, seed, 6), gFam),
      groom_mother_name: parent(pick(lo.mothers, seed, 7), gFam),
      groom_family_name: gFam,
      groom_family_address: pick(lo.homes, seed, 8),
      bride_father_name: parent(pick(lo.fathers, seed, 9), bFam),
      bride_mother_name: parent(pick(lo.mothers, seed, 10), bFam),
      bride_family_name: bFam,
      bride_family_address: pick(lo.homes, seed, 11),
      cultural_blessing_header: tr.opening,
    },
    events,
    photos: DEMO_SCENES.map((scene, i) => ({
      id: `demo-photo-${i}`,
      url: demoPhotoUrl(scene, tr.imageGroup),
      caption: demoPhotoCaption(scene, tr.imageGroup),
      is_cover: i === 0,
      sort_order: i,
    })),
    sections,
    wishes,
    personalized_guest: null,
    customisations: {
      ...cust,
      gift_enabled: true,
      rsvp_custom_questions: tr.rsvpQuestions,
      custom_styles: {
        ...(cust.custom_styles || {}),
        display_order: sample?.bride ? "bride_first" : (cust.custom_styles?.display_order ?? "groom_first"),
        opening_words_mode: "custom",
        opening_words: tr.opening,
        envelope_greeting: tr.envelope,
        groom_parent_title: tr.parentTitle,
        bride_parent_title: tr.parentTitle,
        reception_date: isoDate(weddingDay, reception.offsetDays),
        reception_time: reception.start,
        venue_heading: receptionVenue.split(", ")[0],
        venue_address: receptionVenue,
        dress_code_description: tr.dressCode,
        dress_code_colors: [palette.primary, palette.accent, mix(palette.primary, "#ffffff", 0.7), palette.secondary],
        schedule_items: tr.schedule.map(([time, event], i) => ({ id: `demo-sch-${i}`, time, event })),
        gift_methods: giftMethods,
        gift_display_mode: "gift_box",
        thank_you_message: tr.thankYou,
        hero_photo_url: tpl.design_config?.supports_hero_photo ? demoPhotoUrl("ceremony", tr.imageGroup) : "",
      },
    },
  };
}
