import React, { useEffect, useRef, useState } from "react";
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
} from "lucide-react";
import { InvitationData } from "@/types/api";
import { formatRegionalDate, isRtlLang, t } from "@/utils/i18n";
import { Button, Input, Select, Textarea } from "@/components/ui/DesignSystem";

interface ConfigurableInvitationViewProps {
  invitation: InvitationData;
  isPublicLive?: boolean;
  guestToken?: string | null;
  onSubmitRsvp?: (payload: any) => Promise<void>;
  onSubmitWish?: (payload: any) => Promise<void>;
}

export const ConfigurableInvitationView: React.FC<ConfigurableInvitationViewProps> = ({
  invitation,
  isPublicLive = false,
  guestToken,
  onSubmitRsvp,
  onSubmitWish,
}) => {
  const cust = invitation.customisations;
  const tplDesign = invitation.template?.design_config || {};
  const primary = cust.primary_color || "#173F35";
  const secondary = cust.secondary_color || "#F8F5EF";
  const accent = cust.accent_color || "#C6A66B";
  const bg = cust.background_color || "#FCF9F3";
  const text = cust.text_color || "#292B29";
  const headingFont = cust.heading_font || '"Cormorant Garamond", Georgia, serif';
  const bodyFont = cust.body_font || '"Plus Jakarta Sans", sans-serif';
  const lang = invitation.invitation_language || "en";
  const rtl = isRtlLang(lang);

  // Envelope reveal for live public view
  const [opened, setOpened] = useState(!isPublicLive);
  // Countdown state
  const [countdown, setCountdown] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0, passed: false });
  // Music state (Web Audio synthesizer fallback for curated library + HTMLAudio for custom upload)
  const [playing, setPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const oscRef = useRef<OscillatorNode | null>(null);

  // Lightbox & Carousel
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [carouselIdx, setCarouselIdx] = useState(0);

  // RSVP form state
  const [rsvpName, setRsvpName] = useState(invitation.personalized_guest?.full_name || "");
  const [rsvpStatus, setRsvpStatus] = useState<"attending" | "not_attending" | "maybe">("attending");
  const [rsvpCount, setRsvpCount] = useState(1);
  const [rsvpEventId, setRsvpEventId] = useState<string>(invitation.events?.[0]?.id || "");
  const [rsvpDietary, setRsvpDietary] = useState("");
  const [rsvpNotes, setRsvpNotes] = useState("");
  const [rsvpSubmitting, setRsvpSubmitting] = useState(false);
  const [rsvpDone, setRsvpDone] = useState(false);

  // Wish form state
  const [wishName, setWishName] = useState(invitation.personalized_guest?.full_name || "");
  const [wishRel, setWishRel] = useState("");
  const [wishMsg, setWishMsg] = useState("");
  const [wishSending, setWishSending] = useState(false);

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

  const visibleSections = new Set(
    (invitation.sections || []).filter((s) => s.is_visible).map((s) => s.section_key)
  );
  const showSec = (k: string) => invitation.sections.length === 0 || visibleSections.has(k);

  const brideName = invitation.couple_details.bride_display_name || invitation.couple_details.bride_full_name || "Bride";
  const groomName = invitation.couple_details.groom_display_name || invitation.couple_details.groom_full_name || "Groom";
  const fontScaleClass = cust.font_scale === "lg" ? "text-lg" : cust.font_scale === "sm" ? "text-sm" : "text-base";

  if (!opened) {
    return (
      <div
        dir={rtl ? "rtl" : "ltr"}
        style={{ backgroundColor: primary, color: bg, fontFamily: bodyFont }}
        className="flex min-h-[560px] flex-col items-center justify-center rounded-3xl p-8 text-center shadow-2xl"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          className="max-w-md space-y-6 rounded-3xl border p-10"
          style={{ borderColor: accent, backgroundColor: "rgba(255,255,255,0.06)" }}
        >
          {invitation.template?.assets?.motif && (
            <img src={invitation.template.assets.motif} alt="Wedding crest" className="mx-auto h-24 object-contain" />
          )}
          {invitation.personalized_guest && (
            <div className="rounded-full px-4 py-1.5 text-xs font-medium" style={{ backgroundColor: accent, color: text }}>
              Personal Invitation for {invitation.personalized_guest.full_name}
            </div>
          )}
          <p className="text-xs uppercase tracking-[0.28em]" style={{ color: accent }}>Wedding Invitation</p>
          <h1 style={{ fontFamily: headingFont }} className="text-5xl font-semibold">
            {brideName} & {groomName}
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
            style={{ backgroundColor: accent, color: text }}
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
        backgroundImage: invitation.template?.assets?.background
          ? `url(${invitation.template.assets.background})`
          : undefined,
      }}
      className={`relative overflow-hidden rounded-3xl border shadow-xl ${fontScaleClass}`}
    >
      {invitation.music.audio_url && <audio ref={audioRef} src={invitation.music.audio_url} loop />}

      {/* Floating Music Bar */}
      {invitation.music.is_enabled && showSec("music") && (
        <div className="sticky top-3 z-20 flex justify-end px-4 pt-3">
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
        </div>
      )}

      {/* 1. HERO SECTION */}
      {showSec("hero") && (
        <section className="px-6 py-12 text-center sm:px-10">
          <div className="mx-auto max-w-2xl rounded-2xl border p-8 sm:p-10" style={{ borderColor: accent, backgroundColor: `${secondary}EE` }}>
            {invitation.template?.assets?.motif && (
              <img src={invitation.template.assets.motif} alt="Decorative motif" className="mx-auto mb-4 h-24 object-contain" />
            )}
            {invitation.personalized_guest && (
              <div className="mb-4 inline-block rounded-full px-4 py-1 text-xs font-semibold" style={{ backgroundColor: primary, color: bg }}>
                Warmly welcoming {invitation.personalized_guest.full_name}
              </div>
            )}
            <p className="text-xs uppercase tracking-[0.26em]" style={{ color: primary }}>
              {invitation.family_details.cultural_blessing_header || "With Joy & Blessings"}
            </p>
            <h1 style={{ fontFamily: headingFont, color: primary }} className="mt-3 text-5xl font-semibold sm:text-6xl">
              {brideName} <span style={{ color: accent }}>&</span> {groomName}
            </h1>
            <p className="mt-4 text-sm font-medium tracking-wide" style={{ color: primary }}>
              {formatRegionalDate(invitation.wedding_date, lang)}
            </p>
            {invitation.couple_details.invitation_wording && (
              <p className="mt-4 text-sm leading-relaxed opacity-85">{invitation.couple_details.invitation_wording}</p>
            )}
          </div>
        </section>
      )}

      {/* 2. COUNTDOWN */}
      {showSec("countdown") && invitation.wedding_date && (
        <section className="px-6 py-8 text-center" style={{ backgroundColor: primary, color: bg }}>
          <p className="text-xs uppercase tracking-[0.25em]" style={{ color: accent }}>{t(lang, "countdownHeading")}</p>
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
                  <div style={{ fontFamily: headingFont, color: accent }} className="text-3xl font-bold">{val}</div>
                  <div className="text-[11px] uppercase tracking-wider opacity-80">{lbl}</div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* 3. COUPLE & LOVE STORY */}
      {showSec("couple") && (
        <section className="mx-auto max-w-3xl px-6 py-10 text-center space-y-4">
          <div className="grid gap-6 sm:grid-cols-2">
            <div className="rounded-2xl border p-5" style={{ borderColor: `${accent}66`, backgroundColor: secondary }}>
              {invitation.couple_details.bride_photo_url && (
                <img src={invitation.couple_details.bride_photo_url} alt={brideName} className="mx-auto mb-3 h-28 w-28 rounded-full object-cover" />
              )}
              <h3 style={{ fontFamily: headingFont, color: primary }} className="text-2xl font-semibold">
                {invitation.couple_details.bride_full_name || brideName}
              </h3>
              {invitation.family_details.show_family_section && invitation.family_details.bride_father_name && (
                <p className="mt-1 text-xs opacity-75">
                  Daughter of {invitation.family_details.bride_mother_name} & {invitation.family_details.bride_father_name}
                </p>
              )}
            </div>
            <div className="rounded-2xl border p-5" style={{ borderColor: `${accent}66`, backgroundColor: secondary }}>
              {invitation.couple_details.groom_photo_url && (
                <img src={invitation.couple_details.groom_photo_url} alt={groomName} className="mx-auto mb-3 h-28 w-28 rounded-full object-cover" />
              )}
              <h3 style={{ fontFamily: headingFont, color: primary }} className="text-2xl font-semibold">
                {invitation.couple_details.groom_full_name || groomName}
              </h3>
              {invitation.family_details.show_family_section && invitation.family_details.groom_father_name && (
                <p className="mt-1 text-xs opacity-75">
                  Son of {invitation.family_details.groom_mother_name} & {invitation.family_details.groom_father_name}
                </p>
              )}
            </div>
          </div>
          {showSec("story") && invitation.couple_details.love_story && (
            <div className="rounded-2xl border p-6" style={{ borderColor: `${accent}55`, backgroundColor: secondary }}>
              <Sparkles className="mx-auto mb-2 h-5 w-5" style={{ color: accent }} />
              <h4 style={{ fontFamily: headingFont, color: primary }} className="text-2xl font-semibold">Our Story</h4>
              <p className="mt-2 text-sm leading-relaxed opacity-85">{invitation.couple_details.love_story}</p>
            </div>
          )}
        </section>
      )}

      {/* 4. WEDDING EVENTS & GOOGLE MAPS */}
      {showSec("events") && invitation.events.length > 0 && (
        <section className="mx-auto max-w-3xl px-6 py-8 space-y-5">
          <h2 style={{ fontFamily: headingFont, color: primary }} className="text-center text-3xl font-semibold">
            {t(lang, "eventsHeading")}
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {invitation.events.map((ev, idx) => (
              <div key={ev.id || idx} className="rounded-2xl border p-5 space-y-2.5" style={{ borderColor: accent, backgroundColor: secondary }}>
                <h3 style={{ fontFamily: headingFont, color: primary }} className="text-2xl font-semibold">{ev.event_name}</h3>
                <div className="space-y-1 text-xs opacity-85">
                  {ev.event_date && (
                    <div className="flex items-center gap-2"><Calendar className="h-3.5 w-3.5" style={{ color: primary }} /> {ev.event_date}</div>
                  )}
                  {(ev.start_time || ev.end_time) && (
                    <div className="flex items-center gap-2"><Clock className="h-3.5 w-3.5" style={{ color: primary }} /> {ev.start_time} {ev.end_time ? `– ${ev.end_time}` : ""}</div>
                  )}
                  {ev.venue_name && (
                    <div className="flex items-center gap-2"><MapPin className="h-3.5 w-3.5" style={{ color: primary }} /> {ev.venue_name}</div>
                  )}
                </div>
                {ev.address && <p className="text-xs opacity-70">{ev.address}</p>}
                {ev.dress_code && <p className="text-[11px] font-medium" style={{ color: primary }}>Dress Code: {ev.dress_code}</p>}
                {ev.google_maps_url && (
                  <a
                    href={ev.google_maps_url}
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
        </section>
      )}

      {/* 5. PHOTO GALLERY (Grid / Masonry / Carousel / Lightbox) */}
      {showSec("gallery") && invitation.photos.length > 0 && (
        <section className="mx-auto max-w-3xl px-6 py-8 space-y-4">
          <h2 style={{ fontFamily: headingFont, color: primary }} className="text-center text-3xl font-semibold">Moments Together</h2>
          {cust.gallery_layout === "carousel" || cust.gallery_layout === "slideshow" ? (
            <div className="relative overflow-hidden rounded-2xl border" style={{ borderColor: accent }}>
              <img
                src={invitation.photos[carouselIdx % invitation.photos.length]?.url}
                alt={invitation.photos[carouselIdx % invitation.photos.length]?.caption || "Couple photo"}
                className="h-80 w-full object-cover cursor-pointer"
                onClick={() => setLightboxIdx(carouselIdx % invitation.photos.length)}
              />
              <button
                type="button"
                onClick={() => setCarouselIdx((i) => (i - 1 + invitation.photos.length) % invitation.photos.length)}
                className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-black/50 p-2 text-white"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setCarouselIdx((i) => (i + 1) % invitation.photos.length)}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-black/50 p-2 text-white"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className={cust.gallery_layout === "masonry" ? "columns-2 gap-3 space-y-3" : "grid grid-cols-2 sm:grid-cols-3 gap-3"}>
              {invitation.photos.map((ph, idx) => (
                <div key={ph.id} className="overflow-hidden rounded-xl border break-inside-avoid cursor-pointer" style={{ borderColor: `${accent}55` }} onClick={() => setLightboxIdx(idx)}>
                  <img src={ph.url} alt={ph.caption || "Wedding moment"} className="w-full object-cover hover:scale-105 transition-transform duration-300" />
                  {ph.caption && <p className="p-2 text-[11px] opacity-75">{ph.caption}</p>}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* 6. GIFT / SHAGUN SECTION */}
      {showSec("gift") && cust.gift_enabled && (
        <section className="mx-auto max-w-xl px-6 py-8 text-center">
          <div className="rounded-2xl border p-6 space-y-3" style={{ borderColor: accent, backgroundColor: secondary }}>
            <Gift className="mx-auto h-6 w-6" style={{ color: primary }} />
            <h3 style={{ fontFamily: headingFont, color: primary }} className="text-2xl font-semibold">{t(lang, "giftHeading")}</h3>
            <p className="text-xs opacity-75">Your presence is our finest gift. For blessings from afar ({cust.gift_side} side):</p>
            {cust.gift_qr_url && (
              <img src={cust.gift_qr_url} alt="Gift UPI QR" className="mx-auto h-40 w-40 rounded-xl border object-contain bg-white p-2" />
            )}
            {cust.gift_upi_id && (
              <p className="rounded-lg bg-white/80 py-1.5 px-3 text-xs font-mono font-semibold" style={{ color: primary }}>
                UPI ID: {cust.gift_upi_id}
              </p>
            )}
          </div>
        </section>
      )}

      {/* 7. RSVP FORM */}
      {showSec("rsvp") && (
        <section className="mx-auto max-w-xl px-6 py-8">
          <div className="rounded-2xl border p-6 space-y-4" style={{ borderColor: accent, backgroundColor: secondary }}>
            <h3 style={{ fontFamily: headingFont, color: primary }} className="text-center text-3xl font-semibold">{t(lang, "rsvpHeading")}</h3>
            {rsvpDone ? (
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
                    });
                    setRsvpDone(true);
                  } finally {
                    setRsvpSubmitting(false);
                  }
                }}
                className="space-y-3"
              >
                <Input label="Your Full Name" required value={rsvpName} onChange={(e) => setRsvpName(e.target.value)} />
                <div className="grid grid-cols-2 gap-3">
                  <Select label="Response" value={rsvpStatus} onChange={(e) => setRsvpStatus(e.target.value as any)}>
                    <option value="attending">Joyfully Attending</option>
                    <option value="maybe">Maybe / Tentative</option>
                    <option value="not_attending">Regretfully Unable</option>
                  </Select>
                  <Input label="Guests Attending" type="number" min={1} max={15} value={rsvpCount} onChange={(e) => setRsvpCount(Number(e.target.value))} />
                </div>
                {invitation.events.length > 0 && (
                  <Select label="Event" value={rsvpEventId} onChange={(e) => setRsvpEventId(e.target.value)}>
                    {invitation.events.map((ev) => (
                      <option key={ev.id || ev.event_name} value={ev.id || ""}>{ev.event_name}</option>
                    ))}
                  </Select>
                )}
                <Input label="Dietary Requirements" placeholder="Vegetarian, Vegan, Allergies..." value={rsvpDietary} onChange={(e) => setRsvpDietary(e.target.value)} />
                <Textarea label="Note for the Couple" rows={2} value={rsvpNotes} onChange={(e) => setRsvpNotes(e.target.value)} />
                <Button type="submit" className="w-full" loading={rsvpSubmitting} disabled={!isPublicLive}>
                  {isPublicLive ? "Confirm RSVP" : "RSVP Active When Published"}
                </Button>
              </form>
            )}
          </div>
        </section>
      )}

      {/* 8. GUEST WISHES */}
      {showSec("wishes") && (
        <section className="mx-auto max-w-xl px-6 pb-12 pt-4 space-y-4">
          <h3 style={{ fontFamily: headingFont, color: primary }} className="text-center text-3xl font-semibold">{t(lang, "wishesHeading")}</h3>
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
              className="rounded-2xl border p-4 space-y-3"
              style={{ borderColor: `${accent}66`, backgroundColor: secondary }}
            >
              <div className="grid grid-cols-2 gap-3">
                <Input placeholder="Your Name" required value={wishName} onChange={(e) => setWishName(e.target.value)} />
                <Input placeholder="Relation (e.g. Aunt, Friend)" value={wishRel} onChange={(e) => setWishRel(e.target.value)} />
              </div>
              <Textarea placeholder="Write a warm blessing..." required rows={2} value={wishMsg} onChange={(e) => setWishMsg(e.target.value)} />
              <Button type="submit" size="sm" loading={wishSending}><Heart className="h-3.5 w-3.5" /> Send Blessing</Button>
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
        </section>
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
