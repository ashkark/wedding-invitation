import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  MapPin,
  Calendar,
  Clock,
  Music,
  Volume2,
  VolumeX,
  Heart,
  Gift,
  Sparkles,
  ExternalLink,
  X,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Wand2,
  Globe,
  Lock,
} from "lucide-react";
import { InvitationData } from "@/types/api";
import { formatRegionalDate, isRtlLang, t } from "@/utils/i18n";
import { apiRequest } from "@/services/apiClient";
import { GiftMethodItem, ScheduleEntry } from "@/stores/localDraftStore";
import { Button, Input, Select, Textarea } from "@/components/ui/DesignSystem";
import { FallingPetals, FlagshipEnvelope, InvitationSection } from "@/components/invitation/FlagshipDecor";

interface ConfigurableInvitationViewProps {
  invitation: InvitationData;
  isPublicLive?: boolean;
  guestToken?: string | null;
  onSubmitRsvp?: (payload: any) => Promise<void>;
  onSubmitWish?: (payload: any) => Promise<void>;
}

const OFFLINE_WISH_BANK: Record<string, string[]> = {
  warm: [
    "Wishing you a lifetime of love, gentle mornings, and shared laughter on this new journey together.",
    "May every chapter of your marriage shine brighter than today. Sending heartfelt blessings to both families!",
    "So grateful to celebrate your union. May peace, warmth, and enduring joy always fill your home.",
  ],
  traditional: [
    "May the Almighty shower eternal grace, prosperity, and harmony upon your sacred bond of marriage.",
    "Heartfelt Shubh Vivah blessings for a luminous life together rooted in respect and devotion.",
    "Wishing the newlyweds lifelong health, harmony, and abundant blessings from all elders.",
  ],
  poetic: [
    "Two souls, one timeless melody—may your love deepen with every season you walk hand in hand.",
    "From this sacred day onward, may your story unfold like a sunlit garden in eternal bloom.",
    "Here is to quiet evenings, bold adventures, and a love that only grows kinder with time.",
  ],
  playful: [
    "Congrats to my favorite duo! Wishing you unlimited coffee dates, epic travels, and zero arguments over the remote!",
    "Officially locked in for life! So thrilled to dance the night away celebrating the two of you.",
    "Best wishes to the bride and groom—may your love stay sweet and your anniversary trips stay frequent!",
  ],
};

function buildCalendarMonth(dateStr: string | null) {
  const parsed = dateStr ? new Date(`${dateStr}T12:00:00`) : new Date();
  const valid = !Number.isNaN(parsed.getTime()) ? parsed : new Date();
  const year = valid.getFullYear();
  const month = valid.getMonth();
  const highlightDay = valid.getDate();
  const firstDayOffset = (new Date(year, month, 1).getDay() + 6) % 7; // Monday = 0
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const monthLabel = valid.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  const cells: (number | null)[] = [];
  for (let i = 0; i < firstDayOffset; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  return { monthLabel, highlightDay, cells };
}

function buildGoogleCalendarHref(
  title: string,
  dateStr: string | null,
  startTime: string | null,
  location: string,
  details: string
) {
  const base = (dateStr || "2027-01-16").replace(/-/g, "");
  const cleanHour = (startTime || "09:30").replace(/[^0-9]/g, "").padEnd(4, "0").slice(0, 4);
  const startIso = `${base}T${cleanHour}00`;
  const endHourNum = Math.min(23, Number(cleanHour.slice(0, 2) || 9) + 3);
  const endIso = `${base}T${String(endHourNum).padStart(2, "0")}${cleanHour.slice(2, 4)}00`;
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: title,
    dates: `${startIso}/${endIso}`,
    location,
    details,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function downloadQrCard(title: string, handle: string, primaryHex: string) {
  if (typeof document === "undefined") return;
  const canvas = document.createElement("canvas");
  canvas.width = 480;
  canvas.height = 560;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.fillStyle = "#FAF7F2";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = primaryHex;
  ctx.lineWidth = 6;
  ctx.strokeRect(18, 18, canvas.width - 36, canvas.height - 36);

  ctx.fillStyle = primaryHex;
  ctx.font = "bold 24px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText(title.slice(0, 28), 240, 74);

  // Deterministic visual QR matrix seeded from handle
  const grid = 15;
  const cell = 16;
  const ox = 120;
  const oy = 115;
  let hash = 7;
  for (let i = 0; i < handle.length; i++) hash = (hash * 31 + handle.charCodeAt(i)) % 999983;

  ctx.fillStyle = "#1F221E";
  for (let r = 0; r < grid; r++) {
    for (let c = 0; c < grid; c++) {
      const corner =
        (r < 4 && c < 4) || (r < 4 && c >= grid - 4) || (r >= grid - 4 && c < 4);
      const fill = corner
        ? r === 0 || r === grid - 1 || c === 0 || c === grid - 1 || (r >= 1 && r <= 2 && c >= 1 && c <= 2)
        : ((hash + r * 17 + c * 29) % 3 === 0);
      if (fill) ctx.fillRect(ox + c * cell, oy + r * cell, cell - 2, cell - 2);
    }
  }

  ctx.fillStyle = "#292B29";
  ctx.font = "bold 18px monospace";
  ctx.fillText(handle.slice(0, 32), 240, 415);
  ctx.font = "14px sans-serif";
  ctx.fillStyle = "#6B6B65";
  ctx.fillText("Pranaya Studio • Digital Gift Card", 240, 465);

  const link = document.createElement("a");
  link.download = `gift-${handle.replace(/[^a-zA-Z0-9]/g, "-")}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
}

export const ConfigurableInvitationView: React.FC<ConfigurableInvitationViewProps> = ({
  invitation,
  isPublicLive = false,
  guestToken,
  onSubmitRsvp,
  onSubmitWish,
}) => {
  const cust = invitation.customisations;
  const cs = cust.custom_styles || {};
  const tplDesign = invitation.template?.design_config || {};
  // Flagship templates get the script name font, envelope animation, scroll reveals and dividers.
  const flagship = tplDesign.presentation === "flagship";
  const scriptFont: string = tplDesign.script_font || '"Pinyon Script", "Cormorant Garamond", cursive';
  const primary = cust.primary_color || "#173F35";
  const secondary = cust.secondary_color || "#F8F5EF";
  const accent = cust.accent_color || "#C6A66B";
  const bg = cust.background_color || "#FCF9F3";
  const text = cust.text_color || "#292B29";
  const headingFont = cust.heading_font || '"Cormorant Garamond", Georgia, serif';
  const bodyFont = cust.body_font || '"Plus Jakarta Sans", sans-serif';

  const enabledLangs: string[] =
    Array.isArray(cs.card_languages) && cs.card_languages.length > 0
      ? cs.card_languages
      : [invitation.invitation_language || "en"];
  const [activeLang, setActiveLang] = useState(invitation.invitation_language || "en");
  useEffect(() => {
    setActiveLang(invitation.invitation_language || "en");
  }, [invitation.invitation_language]);

  const lang = activeLang || "en";
  const rtl = isRtlLang(lang);

  // Envelope reveal for live public view
  const [opened, setOpened] = useState(!isPublicLive);
  // Countdown state
  const [countdown, setCountdown] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0, passed: false });
  // Music state
  const [playing, setPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const oscRef = useRef<OscillatorNode | null>(null);

  // Gallery Lightbox & Carousel / Coverflow
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [carouselIdx, setCarouselIdx] = useState(0);

  // RSVP modal & form state
  const [rsvpModalOpen, setRsvpModalOpen] = useState(false);
  const [rsvpName, setRsvpName] = useState(invitation.personalized_guest?.full_name || "");
  const [rsvpStatus, setRsvpStatus] = useState<"attending" | "not_attending" | "maybe">("attending");
  const [rsvpCount, setRsvpCount] = useState(1);
  const [rsvpEventId, setRsvpEventId] = useState<string>(invitation.events?.[0]?.id || "");
  const [rsvpDietary, setRsvpDietary] = useState("");
  const [rsvpNotes, setRsvpNotes] = useState("");
  const [rsvpCustomAnswers, setRsvpCustomAnswers] = useState<Record<string, string>>({});
  const [rsvpSubmitting, setRsvpSubmitting] = useState(false);
  const [rsvpDone, setRsvpDone] = useState(false);

  // Gift modal state
  const [giftModalOpen, setGiftModalOpen] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Wish + AI Wish Suggestions state
  const [wishName, setWishName] = useState(invitation.personalized_guest?.full_name || "");
  const [wishRel, setWishRel] = useState("");
  const [wishMsg, setWishMsg] = useState("");
  const [wishSending, setWishSending] = useState(false);
  const [wishAssistOpen, setWishAssistOpen] = useState(false);
  const [wishTone, setWishTone] = useState<"warm" | "traditional" | "poetic" | "playful">("warm");
  const [wishSuggestions, setWishSuggestions] = useState<string[]>(OFFLINE_WISH_BANK.warm);
  const [loadingWishes, setLoadingWishes] = useState(false);

  useEffect(() => {
    if (!invitation.wedding_date) return;
    const target = new Date(`${invitation.wedding_date}T09:30:00`).getTime();
    const tick = () => {
      const diff = target - Date.now();
      if (diff <= 0) {
        setCountdown({ days: 0, hours: 0, minutes: 0, seconds: 0, passed: true });
        return;
      }
      setCountdown({
        days: Math.floor(diff / 86400000),
        hours: Math.floor((diff / 3600000) % 24),
        minutes: Math.floor((diff / 60000) % 60),
        seconds: Math.floor((diff / 1000) % 60),
        passed: false,
      });
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [invitation.wedding_date]);

  useEffect(() => {
    return () => {
      oscRef.current?.stop();
      audioCtxRef.current?.close();
    };
  }, []);

  // Segment-aware loop handler for uploaded / custom audio
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const startSec = Number(invitation.music.music_start_sec || 0);
    const endSec = Number(invitation.music.music_end_sec || 0);
    const handleTimeUpdate = () => {
      if (endSec > startSec && audio.currentTime >= endSec) {
        audio.currentTime = startSec;
      }
    };
    audio.addEventListener("timeupdate", handleTimeUpdate);
    return () => audio.removeEventListener("timeupdate", handleTimeUpdate);
  }, [invitation.music.music_start_sec, invitation.music.music_end_sec]);

  const toggleMusic = () => {
    if (!invitation.music.is_enabled) return;
    if (playing) {
      audioRef.current?.pause();
      try {
        oscRef.current?.stop();
      } catch {}
      oscRef.current = null;
      setPlaying(false);
      return;
    }
    if (invitation.music.audio_url && audioRef.current) {
      const startSec = Number(invitation.music.music_start_sec || 0);
      if (startSec > 0) audioRef.current.currentTime = startSec;
      audioRef.current.volume = (invitation.music.volume_percent || 65) / 100;
      audioRef.current.play().catch(() => {});
    } else if (typeof window !== "undefined" && (window.AudioContext || (window as any).webkitAudioContext)) {
      const Ctx = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = audioCtxRef.current || new Ctx();
      audioCtxRef.current = ctx;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = 432;
      gain.gain.value = 0.02 * ((invitation.music.volume_percent || 65) / 100);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      oscRef.current = osc;
    }
    setPlaying(true);
  };

  const fetchWishSuggestions = async (toneChoice: "warm" | "traditional" | "poetic" | "playful") => {
    setWishTone(toneChoice);
    setLoadingWishes(true);
    try {
      if (invitation.slug && !invitation.id.startsWith("local-")) {
        const res = await apiRequest<string[]>(
          `/public/invitations/${invitation.slug}/wish-suggestions?relationship=${encodeURIComponent(wishRel || "friend")}&tone=${toneChoice}`,
          { skipAuth: true }
        );
        if (Array.isArray(res.data) && res.data.length > 0) {
          setWishSuggestions(res.data);
          return;
        }
      }
      setWishSuggestions(OFFLINE_WISH_BANK[toneChoice] || OFFLINE_WISH_BANK.warm);
    } catch {
      setWishSuggestions(OFFLINE_WISH_BANK[toneChoice] || OFFLINE_WISH_BANK.warm);
    } finally {
      setLoadingWishes(false);
    }
  };

  const visibleSections = new Set(
    (invitation.sections || []).filter((s) => s.is_visible).map((s) => s.section_key)
  );
  const showSec = (k: string) => {
    if (invitation.sections.length === 0) return true;
    // Allow optional newer sections unless explicitly turned off by a section row
    const hasExplicitRow = invitation.sections.some((s) => s.section_key === k);
    if (!hasExplicitRow && ["dress_code", "schedule", "thank_you", "calendar", "maps"].includes(k)) return true;
    return visibleSections.has(k);
  };

  const brideName =
    invitation.couple_details.bride_display_name || invitation.couple_details.bride_full_name || "Bride";
  const groomName =
    invitation.couple_details.groom_display_name || invitation.couple_details.groom_full_name || "Groom";
  const groomFirst = cs.display_order !== "bride_first";
  const firstPerson = groomFirst ? groomName : brideName;
  const secondPerson = groomFirst ? brideName : groomName;

  const fontScaleClass = cust.font_scale === "lg" ? "text-lg" : cust.font_scale === "sm" ? "text-sm" : "text-base";
  const calendarData = useMemo(() => buildCalendarMonth(invitation.wedding_date), [invitation.wedding_date]);

  const primaryEvent = invitation.events?.[0];
  const primaryVenueLabel = cs.venue_heading || primaryEvent?.venue_name || "Wedding Venue";
  const primaryVenueAddress = cs.venue_address || primaryEvent?.address || "";
  const mapQuery = cs.map_override || primaryVenueAddress || primaryVenueLabel;
  const mapHref =
    primaryEvent?.google_maps_url ||
    (mapQuery ? `https://maps.google.com/?q=${encodeURIComponent(mapQuery)}` : "");
  const mapEmbedUrl = mapQuery ? `https://maps.google.com/maps?q=${encodeURIComponent(mapQuery)}&z=15&output=embed` : "";

  const giftMethods: GiftMethodItem[] = Array.isArray(cs.gift_methods) ? cs.gift_methods : [];
  const scheduleItems: ScheduleEntry[] = Array.isArray(cs.schedule_items) ? cs.schedule_items : [];
  const dressColors: string[] = Array.isArray(cs.dress_code_colors) ? cs.dress_code_colors : [];
  const rsvpMaxPeople =
    cs.rsvp_limit_mode === "fixed"
      ? Number(cs.rsvp_max_people || 2)
      : invitation.personalized_guest?.max_party_size || 15;

  const copyValue = (key: string, val: string) => {
    navigator.clipboard?.writeText(val).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const renderRsvpForm = () =>
    rsvpDone ? (
      <div className="py-4 text-center text-sm font-medium" style={{ color: primary }}>
        Thank you! Your RSVP has been lovingly recorded.
      </div>
    ) : (
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (!onSubmitRsvp) return;
          setRsvpSubmitting(true);
          try {
            await onSubmitRsvp({
              event_id: rsvpEventId || null,
              respondent_name: rsvpName,
              attendance_status: rsvpStatus,
              guest_count: rsvpCount,
              dietary_requirements: rsvpDietary || null,
              notes: rsvpNotes || null,
              answers: Object.entries(rsvpCustomAnswers).map(([qId, val]) => {
                const q = (cust.rsvp_custom_questions || []).find((x: any) => (x.id || x.label) === qId);
                return { question_text: q?.label || qId, answer_text: val };
              }),
            });
            setRsvpDone(true);
          } finally {
            setRsvpSubmitting(false);
          }
        }}
        className="space-y-3 text-left"
      >
        <Input label="Your Full Name" required value={rsvpName} onChange={(e) => setRsvpName(e.target.value)} />
        <div className="grid grid-cols-2 gap-3">
          <Select label="Response" value={rsvpStatus} onChange={(e) => setRsvpStatus(e.target.value as any)}>
            <option value="attending">Joyfully Attending</option>
            <option value="maybe">Maybe / Tentative</option>
            <option value="not_attending">Regretfully Unable</option>
          </Select>
          <Input
            label={`Guests (Max ${rsvpMaxPeople})`}
            type="number"
            min={1}
            max={rsvpMaxPeople}
            value={rsvpCount}
            onChange={(e) => setRsvpCount(Math.min(rsvpMaxPeople, Math.max(1, Number(e.target.value))))}
          />
        </div>
        {invitation.events.length > 0 && (
          <Select label="Event" value={rsvpEventId} onChange={(e) => setRsvpEventId(e.target.value)}>
            {invitation.events.map((ev) => (
              <option key={ev.id || ev.event_name} value={ev.id || ""}>
                {ev.event_name}
              </option>
            ))}
          </Select>
        )}
        <Input
          label="Dietary Requirements"
          placeholder="Vegetarian, Vegan, Allergies..."
          value={rsvpDietary}
          onChange={(e) => setRsvpDietary(e.target.value)}
        />
        {(cust.rsvp_custom_questions || []).map((q: any, qi: number) => {
          const qKey = q.id || q.label || `q-${qi}`;
          return q.type === "yes_no" ? (
            <Select
              key={qKey}
              label={q.label}
              value={rsvpCustomAnswers[qKey] || "Yes"}
              onChange={(e) => setRsvpCustomAnswers({ ...rsvpCustomAnswers, [qKey]: e.target.value })}
            >
              <option value="Yes">Yes</option>
              <option value="No">No</option>
            </Select>
          ) : (
            <Input
              key={qKey}
              label={q.label}
              value={rsvpCustomAnswers[qKey] || ""}
              onChange={(e) => setRsvpCustomAnswers({ ...rsvpCustomAnswers, [qKey]: e.target.value })}
            />
          );
        })}
        <Textarea label="Note for the Couple" rows={2} value={rsvpNotes} onChange={(e) => setRsvpNotes(e.target.value)} />
        <Button type="submit" className="w-full" loading={rsvpSubmitting} disabled={!isPublicLive}>
          {isPublicLive ? "Confirm RSVP" : "RSVP Active When Published"}
        </Button>
      </form>
    );

  // ==================== ENVELOPE INTRO SCREEN ====================
  if (!opened && flagship) {
    return (
      <FlagshipEnvelope
        primary={primary}
        accent={accent}
        bg={bg}
        secondary={secondary}
        text={text}
        headingFont={headingFont}
        scriptFont={scriptFont}
        bodyFont={bodyFont}
        greeting={cs.envelope_greeting || "You are invited"}
        guestLine={invitation.personalized_guest ? `Dear ${invitation.personalized_guest.full_name}` : null}
        firstName={firstPerson}
        secondName={secondPerson}
        dateLabel={formatRegionalDate(invitation.wedding_date, lang)}
        backgroundUrl={invitation.template?.assets?.background}
        onOpened={() => {
          setOpened(true);
          if (invitation.music.is_enabled && invitation.music.autoplay_after_interaction) {
            toggleMusic();
          }
        }}
      />
    );
  }

  if (!opened) {
    const sharePhoto = cs.share_preview_photo_url || cs.hero_photo_url;
    const bgAssetUrl = invitation.template?.assets?.background;
    return (
      <div
        dir={rtl ? "rtl" : "ltr"}
        style={{
          backgroundColor: bg,
          color: text,
          fontFamily: bodyFont,
          backgroundImage: bgAssetUrl ? `url(${bgAssetUrl})` : undefined,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
        className="relative flex min-h-[560px] flex-col items-center justify-center overflow-hidden rounded-3xl p-6 text-center shadow-2xl sm:p-8"
      >
        <div
          aria-hidden="true"
          className="absolute inset-0 backdrop-blur-[2px]"
          style={{ backgroundColor: `${bg}99` }}
        />
        <motion.div
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          className="relative z-10 max-w-md w-full space-y-5 rounded-3xl border p-8 shadow-2xl backdrop-blur-md sm:p-10"
          style={{ borderColor: accent, backgroundColor: `${secondary}F2` }}
        >
          {cs.share_preview_mode === "photo" && sharePhoto ? (
            <img
              src={sharePhoto}
              alt={`${firstPerson} & ${secondPerson}`}
              className="mx-auto h-44 w-full rounded-2xl border object-cover"
              style={{ borderColor: `${accent}88` }}
            />
          ) : (
            invitation.template?.assets?.motif && (
              <img src={invitation.template.assets.motif} alt="Wedding crest" className="mx-auto h-24 object-contain" />
            )
          )}
          {invitation.personalized_guest && (
            <div className="rounded-full px-4 py-1.5 text-xs font-medium" style={{ backgroundColor: accent, color: text }}>
              Personal Invitation for {invitation.personalized_guest.full_name}
            </div>
          )}
          <p className="text-xs uppercase tracking-[0.28em]" style={{ color: accent }}>
            {cs.envelope_greeting || "Cordially Invites"}
          </p>
          <h1 style={{ fontFamily: headingFont, color: primary }} className="text-4xl font-semibold sm:text-5xl">
            {firstPerson} <span style={{ color: accent }}>&</span> {secondPerson}
          </h1>
          <p className="text-sm opacity-85">
            {invitation.personalized_guest?.personal_greeting || formatRegionalDate(invitation.wedding_date, lang)}
          </p>
          <button
            type="button"
            onClick={() => {
              setOpened(true);
              if (invitation.music.is_enabled && invitation.music.autoplay_after_interaction) {
                toggleMusic();
              }
            }}
            style={{ backgroundColor: primary, color: bg }}
            className="rounded-full px-8 py-3 text-sm font-semibold shadow-lg transition-transform hover:scale-105"
          >
            Open Invitation
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div
      dir={rtl ? "rtl" : "ltr"}
      style={{
        backgroundColor: bg,
        color: text,
        fontFamily: bodyFont,
        // Flagship templates frame the card with artwork bands instead (rendered below).
        backgroundImage:
          invitation.template?.assets?.background && !flagship
            ? `url(${invitation.template.assets.background})`
            : undefined,
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
      }}
      className={`relative overflow-hidden rounded-3xl border shadow-xl ${fontScaleClass}`}
    >
      {flagship && invitation.template?.assets?.background && (
        <>
          {(["top", "bottom"] as const).map((edge) => (
            <div
              key={edge}
              aria-hidden="true"
              className={`pointer-events-none absolute inset-x-0 z-0 ${edge === "top" ? "top-0" : "bottom-0"}`}
              style={{
                aspectRatio: "2 / 1",
                backgroundImage: `url(${invitation.template!.assets!.background})`,
                backgroundSize: "100% auto",
                backgroundPosition: `${edge} center`,
                backgroundRepeat: "no-repeat",
                WebkitMaskImage: `linear-gradient(to ${edge === "top" ? "bottom" : "top"}, black 65%, transparent)`,
                maskImage: `linear-gradient(to ${edge === "top" ? "bottom" : "top"}, black 65%, transparent)`,
              }}
            />
          ))}
        </>
      )}
      {flagship && <FallingPetals color={accent} />}
      {invitation.music.audio_url && <audio ref={audioRef} src={invitation.music.audio_url} loop />}

      {/* Top Sticky Floating Controls: Language Switcher + Music Player */}
      <div className="sticky top-3 z-20 flex items-center justify-between gap-2 px-4 pt-3">
        <div>
          {enabledLangs.length > 1 && (
            <div
              className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium shadow-md"
              style={{ backgroundColor: `${secondary}EE`, borderColor: `${accent}88`, color: primary }}
            >
              <Globe className="h-3 w-3" />
              {enabledLangs.map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setActiveLang(code)}
                  className={`rounded-full px-1.5 py-0.5 uppercase ${activeLang === code ? "font-bold underline" : "opacity-65"}`}
                >
                  {code}
                </button>
              ))}
            </div>
          )}
        </div>
        {invitation.music.is_enabled && showSec("music") && (
          <button
            type="button"
            onClick={toggleMusic}
            style={{ backgroundColor: primary, color: bg, borderColor: accent }}
            className="inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium shadow-md"
          >
            {playing ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            <Music className="h-3 w-3" />
            <span>{playing ? invitation.music.track_title || "Playing" : "Play Music"}</span>
          </button>
        )}
      </div>

      {/* 1. HERO SECTION (Supports Hero Photo Layout & Motif Layout) */}
      {showSec("hero") && (
        <InvitationSection flagship={flagship} className={flagship ? "px-6 pb-6 pt-16 text-center sm:px-10 sm:pt-20" : "px-6 py-10 text-center sm:px-10"}>
          <div
            className={flagship ? "mx-auto max-w-2xl p-4 sm:p-6" : "mx-auto max-w-2xl rounded-2xl border p-7 sm:p-10"}
            style={flagship ? undefined : { borderColor: accent, backgroundColor: `${secondary}EE` }}
          >
            {cs.hero_photo_url ? (
              <div className="mb-6 overflow-hidden rounded-2xl border" style={{ borderColor: accent }}>
                <img
                  src={cs.hero_photo_url}
                  alt={`${firstPerson} and ${secondPerson}`}
                  className="h-72 w-full object-cover sm:h-80"
                />
              </div>
            ) : (
              invitation.template?.assets?.motif && (
                <motion.img
                  src={invitation.template.assets.motif}
                  alt="Decorative motif"
                  className="mx-auto mb-4 h-24 object-contain"
                  animate={flagship ? { y: [0, -6, 0] } : undefined}
                  transition={flagship ? { duration: 5, repeat: Infinity, ease: "easeInOut" } : undefined}
                />
              )
            )}

            {invitation.personalized_guest && (
              <div
                className="mb-4 inline-block rounded-full px-4 py-1 text-xs font-semibold"
                style={{ backgroundColor: primary, color: bg }}
              >
                Warmly welcoming {invitation.personalized_guest.full_name}
              </div>
            )}

            <p
              className={flagship ? "text-[11px] uppercase tracking-[0.45em]" : "text-xs uppercase tracking-[0.26em]"}
              style={{ color: primary, fontFamily: flagship ? headingFont : undefined }}
            >
              {cs.opening_words_mode === "custom" && cs.opening_words
                ? cs.opening_words
                : invitation.family_details.cultural_blessing_header || "With Joy & Blessings"}
            </p>
            {flagship ? (
              <>
                <h1 style={{ fontFamily: scriptFont, color: primary }} className="mt-6 text-6xl font-normal leading-[1.15] sm:text-7xl">
                  <span className="block">{firstPerson}</span>
                  <span className="block text-4xl sm:text-5xl" style={{ color: accent }}>&</span>
                  <span className="block">{secondPerson}</span>
                </h1>
                <div className="mt-6 flex items-center justify-center gap-4" style={{ color: primary }}>
                  <span className="hidden h-px w-12 shrink-0 sm:block" style={{ backgroundColor: accent }} />
                  <p className="text-xs uppercase tracking-[0.28em] sm:text-sm" style={{ fontFamily: headingFont }}>
                    {formatRegionalDate(invitation.wedding_date, lang)}
                  </p>
                  <span className="hidden h-px w-12 shrink-0 sm:block" style={{ backgroundColor: accent }} />
                </div>
              </>
            ) : (
              <>
                <h1 style={{ fontFamily: headingFont, color: primary }} className="mt-3 text-5xl font-semibold sm:text-6xl">
                  {firstPerson} <span style={{ color: accent }}>&</span> {secondPerson}
                </h1>
                <p className="mt-4 text-sm font-medium tracking-wide" style={{ color: primary }}>
                  {formatRegionalDate(invitation.wedding_date, lang)}
                </p>
              </>
            )}
            {invitation.couple_details.invitation_wording && (
              <p className="mt-4 whitespace-pre-line text-sm leading-relaxed opacity-85">
                {invitation.couple_details.invitation_wording}
              </p>
            )}
          </div>
        </InvitationSection>
      )}

      {/* 3. COUPLE, PARENTS & LOVE STORY */}
      {showSec("couple") && (
        <InvitationSection flagship={flagship} divider={{ color: accent, leaf: primary }} className="mx-auto max-w-3xl space-y-4 px-6 py-10 text-center">
          <div className="grid gap-6 sm:grid-cols-2">
            {(groomFirst ? ["groom", "bride"] : ["bride", "groom"]).map((side) => {
              const isGroom = side === "groom";
              const photo = isGroom
                ? invitation.couple_details.groom_photo_url
                : invitation.couple_details.bride_photo_url;
              const name = isGroom
                ? invitation.couple_details.groom_full_name || groomName
                : invitation.couple_details.bride_full_name || brideName;
              const roleOrder = isGroom ? cs.groom_birth_order || "Groom" : cs.bride_birth_order || "Bride";
              const parentTitle = isGroom ? cs.groom_parent_title || "Mr. & Mrs." : cs.bride_parent_title || "Mr. & Mrs.";
              const father = isGroom
                ? invitation.family_details.groom_father_name
                : invitation.family_details.bride_father_name;
              const mother = isGroom
                ? invitation.family_details.groom_mother_name
                : invitation.family_details.bride_mother_name;
              const addr = isGroom
                ? invitation.family_details.groom_family_address
                : invitation.family_details.bride_family_address;

              return (
                <div key={side} className="rounded-2xl border p-5" style={{ borderColor: `${accent}66`, backgroundColor: secondary }}>
                  <p className="text-[11px] uppercase tracking-[0.2em]" style={{ color: accent }}>
                    {roleOrder}
                  </p>
                  {photo && (
                    <img src={photo} alt={name} className="mx-auto my-3 h-28 w-28 rounded-full object-cover" />
                  )}
                  <h3 style={{ fontFamily: headingFont, color: primary }} className="mt-1 text-2xl font-semibold">
                    {name}
                  </h3>
                  {invitation.family_details.show_family_section && (father || mother) && (
                    <p className="mt-1.5 text-xs opacity-80">
                      {isGroom ? "Son of" : "Daughter of"} {parentTitle} {mother}
                      {mother && father ? " & " : ""}
                      {father}
                    </p>
                  )}
                  {invitation.family_details.show_family_section && addr && (
                    <p className="mt-1 text-[11px] opacity-65">{addr}</p>
                  )}
                </div>
              );
            })}
          </div>

          {showSec("story") && invitation.couple_details.love_story && (
            <div className="rounded-2xl border p-6" style={{ borderColor: `${accent}55`, backgroundColor: secondary }}>
              <Sparkles className="mx-auto mb-2 h-5 w-5" style={{ color: accent }} />
              <h4 style={{ fontFamily: headingFont, color: primary }} className="text-2xl font-semibold">
                Our Story
              </h4>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed opacity-85">
                {invitation.couple_details.love_story}
              </p>
            </div>
          )}
        </InvitationSection>
      )}

      {/* 4. RECEPTION INFO & WEDDING EVENTS + EMBEDDED GOOGLE MAPS */}
      {showSec("events") && (invitation.events.length > 0 || cs.reception_time) && (
        <InvitationSection flagship={flagship} divider={{ color: accent, leaf: primary }} className="mx-auto max-w-3xl space-y-5 px-6 py-8">
          <h2 style={{ fontFamily: headingFont, color: primary }} className="text-center text-3xl font-semibold">
            {cs.ceremony_heading || t(lang, "eventsHeading")}
          </h2>

          {cs.welcome_reception_times_enabled && (
            <div
              className="mx-auto flex max-w-md items-center justify-around rounded-2xl border px-4 py-3 text-center"
              style={{ borderColor: accent, backgroundColor: secondary }}
            >
              <div>
                <p className="text-[11px] uppercase tracking-wider opacity-70">Welcome Hour</p>
                <p className="font-semibold" style={{ color: primary }}>{cs.welcome_time || "17:30"}</p>
              </div>
              <div className="h-6 w-px opacity-30" style={{ backgroundColor: accent }} />
              <div>
                <p className="text-[11px] uppercase tracking-wider opacity-70">
                  {cs.reception_heading || "Reception"}
                </p>
                <p className="font-semibold" style={{ color: primary }}>{cs.party_time || cs.reception_time || "18:30"}</p>
              </div>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            {invitation.events.map((ev, idx) => (
              <div
                key={ev.id || idx}
                className="space-y-2.5 rounded-2xl border p-5"
                style={{ borderColor: accent, backgroundColor: secondary }}
              >
                <h3 style={{ fontFamily: headingFont, color: primary }} className="whitespace-pre-line text-2xl font-semibold">
                  {ev.event_name}
                </h3>
                <div className="space-y-1 text-xs opacity-85">
                  {ev.event_date && (
                    <div className="flex items-center gap-2">
                      <Calendar className="h-3.5 w-3.5" style={{ color: primary }} /> {ev.event_date}
                    </div>
                  )}
                  {(ev.start_time || ev.end_time) && (
                    <div className="flex items-center gap-2">
                      <Clock className="h-3.5 w-3.5" style={{ color: primary }} /> {ev.start_time}{" "}
                      {ev.end_time ? `– ${ev.end_time}` : ""}
                    </div>
                  )}
                  {ev.venue_name && (
                    <div className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5" style={{ color: primary }} /> {ev.venue_name}
                    </div>
                  )}
                </div>
                {ev.address && <p className="text-xs opacity-70">{ev.address}</p>}
                {ev.dress_code && (
                  <p className="text-[11px] font-medium" style={{ color: primary }}>
                    Dress Code: {ev.dress_code}
                  </p>
                )}
                {(ev.google_maps_url || ev.address) && (
                  <a
                    href={ev.google_maps_url || `https://maps.google.com/?q=${encodeURIComponent(ev.address || ev.venue_name || "")}`}
                    target="_blank"
                    rel="noreferrer"
                    style={{ backgroundColor: primary, color: bg }}
                    className="mt-2 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium"
                  >
                    Directions <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            ))}
          </div>

          {/* Embedded Google Map + Venue Location Bar */}
          {cs.show_map !== false && mapEmbedUrl && (
            <div className="overflow-hidden rounded-2xl border p-4 space-y-3" style={{ borderColor: accent, backgroundColor: secondary }}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: primary }}>
                    {primaryVenueLabel}
                  </p>
                  {primaryVenueAddress && <p className="text-xs opacity-75">{primaryVenueAddress}</p>}
                </div>
                {mapHref && (
                  <a
                    href={mapHref}
                    target="_blank"
                    rel="noreferrer"
                    style={{ backgroundColor: primary, color: bg }}
                    className="inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium"
                  >
                    <MapPin className="h-3.5 w-3.5" /> Open Google Maps
                  </a>
                )}
              </div>
              <iframe
                title="Wedding Venue Map"
                src={mapEmbedUrl}
                loading="lazy"
                className="h-56 w-full rounded-xl border-0"
              />
            </div>
          )}
        </InvitationSection>
      )}

      {/* 5. PHOTO GALLERY (Grid / Collage / Masonry / Carousel / Coverflow) */}
      {showSec("gallery") && invitation.photos.length > 0 && (
        <InvitationSection flagship={flagship} divider={{ color: accent, leaf: primary }} className="mx-auto max-w-3xl space-y-4 px-6 py-8">
          <h2 style={{ fontFamily: headingFont, color: primary }} className="text-center text-3xl font-semibold">
            Moments Together
          </h2>

          {cust.gallery_layout === "coverflow" ? (
            <div className="space-y-3">
              <div className="relative flex items-center justify-center gap-2 overflow-hidden py-3">
                {[-1, 0, 1].map((offset) => {
                  const idx = (carouselIdx + offset + invitation.photos.length) % invitation.photos.length;
                  const ph = invitation.photos[idx];
                  if (!ph || (offset !== 0 && invitation.photos.length < 2)) return null;
                  return (
                    <div
                      key={`${ph.id}-${offset}`}
                      onClick={() => (offset === 0 ? setLightboxIdx(idx) : setCarouselIdx(idx))}
                      className={`cursor-pointer overflow-hidden rounded-2xl border transition-all duration-300 ${
                        offset === 0 ? "z-10 w-64 scale-100 shadow-2xl sm:w-80" : "w-36 scale-90 opacity-60 sm:w-44"
                      }`}
                      style={{ borderColor: accent }}
                    >
                      <img src={ph.url} alt={ph.caption || "Moment"} className="h-64 w-full object-cover sm:h-72" />
                    </div>
                  );
                })}
                <button
                  type="button"
                  aria-label="Previous photo"
                  onClick={() => setCarouselIdx((i) => (i - 1 + invitation.photos.length) % invitation.photos.length)}
                  className="absolute left-2 z-20 rounded-full bg-black/55 p-2 text-white"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="Next photo"
                  onClick={() => setCarouselIdx((i) => (i + 1) % invitation.photos.length)}
                  className="absolute right-2 z-20 rounded-full bg-black/55 p-2 text-white"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
              {invitation.photos[carouselIdx % invitation.photos.length]?.caption && (
                <p className="text-center text-xs opacity-75">
                  {invitation.photos[carouselIdx % invitation.photos.length]?.caption}
                </p>
              )}
            </div>
          ) : cust.gallery_layout === "carousel" || cust.gallery_layout === "slideshow" ? (
            <div className="relative overflow-hidden rounded-2xl border" style={{ borderColor: accent }}>
              <img
                src={invitation.photos[carouselIdx % invitation.photos.length]?.url}
                alt={invitation.photos[carouselIdx % invitation.photos.length]?.caption || "Couple photo"}
                className="h-80 w-full cursor-pointer object-cover"
                onClick={() => setLightboxIdx(carouselIdx % invitation.photos.length)}
              />
              <button
                type="button"
                aria-label="Previous slide"
                onClick={() => setCarouselIdx((i) => (i - 1 + invitation.photos.length) % invitation.photos.length)}
                className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-black/50 p-2 text-white"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Next slide"
                onClick={() => setCarouselIdx((i) => (i + 1) % invitation.photos.length)}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-black/50 p-2 text-white"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          ) : cust.gallery_layout === "collage" ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {invitation.photos.map((ph, idx) => (
                <div
                  key={ph.id}
                  className={`cursor-pointer overflow-hidden rounded-2xl border ${
                    idx === 0 ? "col-span-2 row-span-2" : ""
                  }`}
                  style={{ borderColor: `${accent}55` }}
                  onClick={() => setLightboxIdx(idx)}
                >
                  <img
                    src={ph.url}
                    alt={ph.caption || "Wedding moment"}
                    className={`w-full object-cover transition-transform duration-300 hover:scale-105 ${
                      idx === 0 ? "h-full min-h-[240px]" : "h-36"
                    }`}
                  />
                </div>
              ))}
            </div>
          ) : (
            <div
              className={
                cust.gallery_layout === "masonry" ? "columns-2 gap-3 space-y-3" : "grid grid-cols-2 gap-3 sm:grid-cols-3"
              }
            >
              {invitation.photos.map((ph, idx) => (
                <div
                  key={ph.id}
                  className="break-inside-avoid cursor-pointer overflow-hidden rounded-xl border"
                  style={{ borderColor: `${accent}55` }}
                  onClick={() => setLightboxIdx(idx)}
                >
                  <img
                    src={ph.url}
                    alt={ph.caption || "Wedding moment"}
                    className="w-full object-cover transition-transform duration-300 hover:scale-105"
                  />
                  {ph.caption && <p className="p-2 text-[11px] opacity-75">{ph.caption}</p>}
                </div>
              ))}
            </div>
          )}
        </InvitationSection>
      )}

      {/* 2. COUNTDOWN & INTERACTIVE CALENDAR */}
      {(showSec("countdown") || showSec("calendar")) && invitation.wedding_date && (
        <InvitationSection flagship={flagship} divider={{ color: accent, leaf: primary }} className="px-6 py-8 text-center" style={{ backgroundColor: `${secondary}EE`, color: primary }}>
          {cs.show_countdown !== false && showSec("countdown") && (
            <div>
              <p className="text-xs uppercase tracking-[0.25em]" style={{ color: accent }}>
                {t(lang, "countdownHeading")}
              </p>
              {countdown.passed ? (
                <p style={{ fontFamily: headingFont }} className="mt-3 text-3xl">
                  Happily Celebrated — Thank You for Your Blessings!
                </p>
              ) : (
                <div className="mx-auto mt-4 grid max-w-md grid-cols-4 gap-3">
                  {[
                    ["Days", countdown.days],
                    ["Hours", countdown.hours],
                    ["Mins", countdown.minutes],
                    ["Secs", countdown.seconds],
                  ].map(([lbl, val]) => (
                    <div key={String(lbl)} className="rounded-xl border p-3" style={{ borderColor: `${accent}66` }}>
                      <div style={{ fontFamily: headingFont, color: primary }} className="text-3xl font-bold">
                        {val}
                      </div>
                      <div className="text-[11px] uppercase tracking-wider opacity-80">{lbl}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Save-The-Date Month Calendar Grid + Add to Google Calendar */}
          {showSec("calendar") && (
            <div className="mx-auto mt-6 max-w-xs rounded-2xl border p-4" style={{ borderColor: `${accent}66`, backgroundColor: bg }}>
              <p style={{ fontFamily: headingFont, color: primary }} className="text-lg font-semibold">
                {calendarData.monthLabel}
              </p>
              <div className="mt-2 grid grid-cols-7 gap-1 text-[10px] uppercase opacity-70">
                {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
                  <span key={`${d}-${i}`}>{d}</span>
                ))}
              </div>
              <div className="mt-1 grid grid-cols-7 gap-1 text-xs">
                {calendarData.cells.map((day, i) => (
                  <div
                    key={i}
                    className={`flex h-7 items-center justify-center rounded-full ${
                      day === calendarData.highlightDay ? "font-bold shadow" : "opacity-85"
                    }`}
                    style={
                      day === calendarData.highlightDay
                        ? { color: primary }
                        : undefined
                    }
                  >
                    {day === calendarData.highlightDay ? (
                      <span className="relative flex h-7 w-7 items-center justify-center">
                        <Heart className="absolute h-7 w-7" style={{ color: accent, fill: `${accent}55` }} aria-hidden="true" />
                        <span className="relative">{day}</span>
                      </span>
                    ) : (
                      day || ""
                    )}
                  </div>
                ))}
              </div>
              <a
                href={buildGoogleCalendarHref(
                  `${firstPerson} & ${secondPerson} Wedding`,
                  invitation.wedding_date,
                  primaryEvent?.start_time || "09:30",
                  primaryVenueAddress || primaryVenueLabel,
                  cs.thank_you_message || "Join us to celebrate our wedding!"
                )}
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-[11px] font-medium hover:opacity-90"
                style={{ borderColor: accent, color: primary }}
              >
                <Calendar className="h-3 w-3" /> Add to Google Calendar
              </a>
            </div>
          )}
        </InvitationSection>
      )}

      {/* 9. RSVP SECTION (Supports both Button Modal & Inline Direct Form) */}
      {showSec("rsvp") && (
        <InvitationSection flagship={flagship} divider={{ color: accent, leaf: primary }} className="mx-auto max-w-xl px-6 py-8">
          <div className="space-y-4 rounded-2xl border p-6 text-center" style={{ borderColor: accent, backgroundColor: secondary }}>
            <h3 style={{ fontFamily: headingFont, color: primary }} className="text-3xl font-semibold">
              {t(lang, "rsvpHeading")}
            </h3>
            {cs.rsvp_display_style === "button" ? (
              <div className="space-y-3">
                <p className="text-xs opacity-75">Kindly let us know if you will join our celebration.</p>
                <Button type="button" onClick={() => setRsvpModalOpen(true)}>
                  Confirm Attendance
                </Button>
              </div>
            ) : (
              renderRsvpForm()
            )}
          </div>
        </InvitationSection>
      )}

      {/* 6. DRESS CODE COLOR PALETTE */}
      {showSec("dress_code") && (dressColors.length > 0 || cs.dress_code_description) && (
        <InvitationSection flagship={flagship} divider={{ color: accent, leaf: primary }} className="mx-auto max-w-xl px-6 py-6 text-center">
          <div className="space-y-3 rounded-2xl border p-6" style={{ borderColor: accent, backgroundColor: secondary }}>
            <h3 style={{ fontFamily: headingFont, color: primary }} className="text-2xl font-semibold">
              {cs.dress_code_heading || "DRESS CODE"}
            </h3>
            {cs.dress_code_description && <p className="text-sm opacity-80">{cs.dress_code_description}</p>}
            {dressColors.length > 0 && (
              <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                {dressColors.map((hex, i) => (
                  <div key={`${hex}-${i}`} className="flex flex-col items-center gap-1">
                    <span
                      className="h-9 w-9 rounded-full border-2 shadow-sm"
                      style={{ backgroundColor: hex, borderColor: accent }}
                      title={hex}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </InvitationSection>
      )}

      {/* 7. WEDDING DAY SCHEDULE TIMELINE */}
      {showSec("schedule") && scheduleItems.length > 0 && (
        <InvitationSection flagship={flagship} divider={{ color: accent, leaf: primary }} className="mx-auto max-w-xl px-6 py-6">
          <div className="space-y-4 rounded-2xl border p-6" style={{ borderColor: accent, backgroundColor: secondary }}>
            <h3 style={{ fontFamily: headingFont, color: primary }} className="text-center text-2xl font-semibold">
              {cs.schedule_heading || "WEDDING DAY SCHEDULE"}
            </h3>
            <div className="relative space-y-3 border-l-2 pl-6 ml-3" style={{ borderColor: `${accent}88` }}>
              {scheduleItems.map((item, idx) => (
                <div key={item.id || idx} className="relative flex items-baseline justify-between gap-4">
                  <span
                    className="absolute -left-[37px] top-0 flex h-6 w-6 items-center justify-center rounded-full border text-[10px] font-semibold"
                    style={{ backgroundColor: bg, borderColor: accent, color: primary }}
                  >
                    {idx + 1}
                  </span>
                  <span className="font-mono text-xs font-semibold" style={{ color: primary }}>
                    {item.time}
                  </span>
                  <span className="text-sm font-medium">{item.event}</span>
                </div>
              ))}
            </div>
          </div>
        </InvitationSection>
      )}

      {/* 10. GUEST WISHES + AI WISH SUGGESTIONS (🪄) */}
      {showSec("wishes") && (
        <InvitationSection flagship={flagship} divider={{ color: accent, leaf: primary }} className="mx-auto max-w-xl space-y-4 px-6 pb-8 pt-4">
          <h3 style={{ fontFamily: headingFont, color: primary }} className="text-center text-3xl font-semibold">
            {t(lang, "wishesHeading")}
          </h3>
          {isPublicLive && onSubmitWish && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setWishSending(true);
                try {
                  await onSubmitWish({
                    sender_name: wishName,
                    relationship_label: wishRel || null,
                    message: wishMsg,
                    guest_token: guestToken || null,
                  });
                  setWishMsg("");
                } finally {
                  setWishSending(false);
                }
              }}
              className="space-y-3 rounded-2xl border p-4"
              style={{ borderColor: `${accent}66`, backgroundColor: secondary }}
            >
              <div className="grid grid-cols-2 gap-3">
                <Input placeholder="Your Name" required value={wishName} onChange={(e) => setWishName(e.target.value)} />
                <Input placeholder="Relation (e.g. Aunt, Friend)" value={wishRel} onChange={(e) => setWishRel(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium opacity-75">Your Blessing Message</span>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !wishAssistOpen;
                      setWishAssistOpen(next);
                      if (next) fetchWishSuggestions(wishTone);
                    }}
                    className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium hover:opacity-80"
                    style={{ borderColor: accent, color: primary }}
                  >
                    <Wand2 className="h-3 w-3" /> Suggest a Wish
                  </button>
                </div>
                {wishAssistOpen && (
                  <div className="rounded-xl border bg-white/90 p-3 space-y-2" style={{ borderColor: `${accent}66` }}>
                    <div className="flex flex-wrap gap-1.5">
                      {(["warm", "traditional", "poetic", "playful"] as const).map((tn) => (
                        <button
                          key={tn}
                          type="button"
                          onClick={() => fetchWishSuggestions(tn)}
                          className={`rounded-full px-2.5 py-0.5 text-[11px] capitalize ${
                            wishTone === tn ? "font-semibold text-white" : "border"
                          }`}
                          style={wishTone === tn ? { backgroundColor: primary } : { borderColor: accent, color: primary }}
                        >
                          {tn}
                        </button>
                      ))}
                    </div>
                    <div className="space-y-1.5">
                      {loadingWishes ? (
                        <p className="text-xs opacity-60">Generating warm suggestions...</p>
                      ) : (
                        wishSuggestions.map((s, si) => (
                          <button
                            key={si}
                            type="button"
                            onClick={() => {
                              setWishMsg(s);
                              setWishAssistOpen(false);
                            }}
                            className="block w-full rounded-lg border border-gold/20 bg-ivory/60 px-2.5 py-1.5 text-left text-xs hover:bg-white"
                          >
                            “{s}”
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
                <Textarea
                  placeholder="Write a warm blessing..."
                  required
                  rows={2}
                  value={wishMsg}
                  onChange={(e) => setWishMsg(e.target.value)}
                />
              </div>
              <Button type="submit" size="sm" loading={wishSending}>
                <Heart className="h-3.5 w-3.5" /> Send Blessing
              </Button>
            </form>
          )}
          <div className="space-y-2.5">
            {(invitation.wishes || []).map((w) => (
              <div key={w.id} className="rounded-xl border p-3.5" style={{ borderColor: `${accent}44`, backgroundColor: secondary }}>
                <div className="flex justify-between text-xs font-semibold" style={{ color: primary }}>
                  <span>{w.sender_name}</span>
                  {w.relationship_label && <span className="opacity-70">{w.relationship_label}</span>}
                </div>
                <p className="mt-1 text-sm opacity-85">{w.message}</p>
              </div>
            ))}
          </div>
        </InvitationSection>
      )}

      {/* 8. GIFT BOX / SHAGUN SECTION */}
      {showSec("gift") && cust.gift_enabled && (giftMethods.length > 0 || cust.gift_qr_url || cust.gift_upi_id) && (
        <InvitationSection flagship={flagship} divider={{ color: accent, leaf: primary }} className="mx-auto max-w-xl px-6 py-8 text-center">
          {cs.gift_display_mode === "direct_qr" ? (
            <div className="space-y-4 rounded-2xl border p-6" style={{ borderColor: accent, backgroundColor: secondary }}>
              <Gift className="mx-auto h-6 w-6" style={{ color: primary }} />
              <h3 style={{ fontFamily: headingFont, color: primary }} className="text-2xl font-semibold">
                {cs.gift_box_title || t(lang, "giftHeading")}
              </h3>
              {cust.gift_qr_url && (
                <img src={cust.gift_qr_url} alt="Gift UPI QR" className="mx-auto h-40 w-40 rounded-xl border bg-white object-contain p-2" />
              )}
              {cust.gift_upi_id && (
                <p className="rounded-lg bg-white/80 px-3 py-1.5 font-mono text-xs font-semibold" style={{ color: primary }}>
                  UPI ID: {cust.gift_upi_id}
                </p>
              )}
              <div className="grid gap-3 text-left">
                {giftMethods.map((gm) => (
                  <div key={gm.id} className="rounded-xl border bg-white/85 p-3.5 text-xs space-y-1.5" style={{ borderColor: `${accent}55` }}>
                    <div className="flex items-center justify-between font-semibold" style={{ color: primary }}>
                      <span>{gm.title_label || gm.method}</span>
                      <span className="rounded-full px-2 py-0.5 text-[10px]" style={{ backgroundColor: secondary }}>{gm.for_who}</span>
                    </div>
                    <p className="font-mono text-xs">{gm.handle_or_account}</p>
                    {gm.bank_name && <p className="text-[11px] opacity-75">Bank: {gm.bank_name}</p>}
                    <div className="flex gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => copyValue(gm.id, gm.handle_or_account)}
                        className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px]"
                        style={{ borderColor: accent, color: primary }}
                      >
                        <Copy className="h-3 w-3" /> {copiedKey === gm.id ? "Copied" : "Copy"}
                      </button>
                      {!gm.hide_qr && (
                        <button
                          type="button"
                          onClick={() => downloadQrCard(gm.title_label || gm.method, gm.handle_or_account, primary)}
                          className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px]"
                          style={{ borderColor: accent, color: primary }}
                        >
                          <Download className="h-3 w-3" /> Save QR
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-3 rounded-2xl border p-6" style={{ borderColor: accent, backgroundColor: secondary }}>
              <Gift className="mx-auto h-7 w-7" style={{ color: primary }} />
              <h3 style={{ fontFamily: headingFont, color: primary }} className="text-2xl font-semibold">
                {cs.gift_box_title || t(lang, "giftHeading")}
              </h3>
              <p className="text-xs opacity-75">
                {cs.gift_display_mode === "envelope"
                  ? "Open our sacred celebration envelope to send warm blessings from afar."
                  : "Tap the gift box below to view couple gift options & QR codes."}
              </p>
              <button
                type="button"
                onClick={() => setGiftModalOpen(true)}
                style={{ backgroundColor: primary, color: bg }}
                className="inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-xs font-semibold shadow transition-transform hover:scale-105"
              >
                <Gift className="h-4 w-4" /> Tap to Open Gift Box
              </button>
            </div>
          )}
        </InvitationSection>
      )}

      {/* 11. THANK YOU NOTE FOOTER */}
      {showSec("thank_you") && cs.thank_you_message && (
        <InvitationSection flagship={flagship} divider={{ color: accent, leaf: primary }} className="mx-auto max-w-2xl px-6 pb-12 pt-4 text-center">
          <div className="rounded-2xl border p-6" style={{ borderColor: `${accent}66`, backgroundColor: `${secondary}CC` }}>
            <Heart className="mx-auto mb-2 h-5 w-5" style={{ color: accent }} />
            <p style={{ fontFamily: headingFont, color: primary }} className="text-2xl font-medium">
              {cs.thank_you_message}
            </p>
            <p className="mt-2 text-xs uppercase tracking-widest opacity-60">
              {firstPerson} & {secondPerson}
            </p>
          </div>
        </InvitationSection>
      )}

      {/* Trial Expired / Limit Reached Lock Overlay on Live View */}
      {isPublicLive && invitation.trial_expired && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-6 backdrop-blur-sm">
          <div className="max-w-md rounded-3xl border border-gold/40 bg-ivory p-8 text-center text-charcoal shadow-2xl space-y-3">
            <Lock className="mx-auto h-8 w-8 text-forest" />
            <h3 className="font-serif text-2xl font-semibold text-forest">Free Trial Limit Reached</h3>
            <p className="text-sm text-charcoal/75">
              This invitation has completed its 3-day free trial or 20-guest preview limit. The couple can unlock unlimited guests from their Pranaya Studio dashboard.
            </p>
          </div>
        </div>
      )}

      {/* Gift Modal (when gift_display_mode === "gift_box" | "envelope") */}
      {giftModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4">
          <div className="max-h-[85vh] w-full max-w-md overflow-y-auto rounded-3xl border border-gold/30 bg-ivory p-6 text-charcoal shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-2xl font-semibold text-forest">
                {cs.gift_box_title || "Gift Box"}
              </h3>
              <button type="button" onClick={() => setGiftModalOpen(false)} className="rounded-full p-1 hover:bg-forest/10">
                <X className="h-5 w-5" />
              </button>
            </div>
            {cust.gift_qr_url && (
              <div className="text-center">
                <img src={cust.gift_qr_url} alt="Gift QR" className="mx-auto h-40 w-40 rounded-xl border bg-white p-2 object-contain" />
              </div>
            )}
            {cust.gift_upi_id && (
              <div className="flex items-center justify-between rounded-xl border border-gold/25 bg-white px-3 py-2 text-xs">
                <span className="font-mono font-semibold">{cust.gift_upi_id}</span>
                <button type="button" onClick={() => copyValue("legacy-upi", cust.gift_upi_id || "")} className="text-forest underline">
                  {copiedKey === "legacy-upi" ? "Copied" : "Copy"}
                </button>
              </div>
            )}
            {giftMethods.map((gm) => (
              <div key={gm.id} className="rounded-xl border border-gold/25 bg-white p-4 text-left text-xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-forest">{gm.title_label || gm.method}</span>
                  <span className="rounded-full bg-sage/20 px-2 py-0.5 text-[10px] text-forest">{gm.for_who}</span>
                </div>
                {gm.account_holder && <p className="opacity-75">Account Holder: {gm.account_holder}</p>}
                {gm.bank_name && <p className="opacity-75">Bank: {gm.bank_name}</p>}
                <p className="font-mono font-semibold text-forest">{gm.handle_or_account}</p>
                {gm.iban && <p className="font-mono text-[11px] opacity-75">IBAN: {gm.iban}</p>}
                {gm.swift_bic && <p className="font-mono text-[11px] opacity-75">SWIFT: {gm.swift_bic}</p>}
                {gm.qr_image_data && (
                  <img src={gm.qr_image_data} alt="Gift QR" className="mx-auto h-32 w-32 rounded-lg border object-contain p-1" />
                )}
                <div className="flex gap-2 pt-1">
                  <Button size="sm" variant="outline" onClick={() => copyValue(gm.id, gm.handle_or_account)}>
                    <Copy className="h-3.5 w-3.5" /> {copiedKey === gm.id ? "Copied" : "Copy Details"}
                  </Button>
                  {!gm.hide_qr && (
                    <Button size="sm" variant="outline" onClick={() => downloadQrCard(gm.title_label || gm.method, gm.handle_or_account, primary)}>
                      <Download className="h-3.5 w-3.5" /> Save QR
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* RSVP Modal (when rsvp_display_style === "button") */}
      {rsvpModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4">
          <div className="max-h-[85vh] w-full max-w-md overflow-y-auto rounded-3xl border border-gold/30 bg-ivory p-6 text-charcoal shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-2xl font-semibold text-forest">{t(lang, "rsvpHeading")}</h3>
              <button type="button" onClick={() => setRsvpModalOpen(false)} className="rounded-full p-1 hover:bg-forest/10">
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderRsvpForm()}
          </div>
        </div>
      )}

      {/* Lightbox Overlay */}
      {lightboxIdx !== null && invitation.photos[lightboxIdx] && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4">
          <button onClick={() => setLightboxIdx(null)} className="absolute right-5 top-5 rounded-full bg-white/15 p-2 text-white">
            <X className="h-6 w-6" />
          </button>
          <img
            src={invitation.photos[lightboxIdx].url}
            alt="Full screen"
            className="max-h-[85vh] max-w-full rounded-xl object-contain"
          />
        </div>
      )}
    </div>
  );
};
