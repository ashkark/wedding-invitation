import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  Eye,
  Gift,
  Globe,
  Image as ImageIcon,
  MapPin,
  MessageCircle,
  Monitor,
  Music,
  PenLine,
  Plus,
  Share2,
  Maximize2,
  Smartphone,
  Tablet as TabletIcon,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { apiRequest } from "@/services/apiClient";
import type { InvitationData, TemplateItem } from "@/types/api";
import { Button } from "@/components/ui/DesignSystem";
import { ConfigurableInvitationView } from "@/components/invitation/ConfigurableInvitationView";
import { useUiStore } from "@/stores/uiStore";
import { formatMoneyMinor } from "@/utils/i18n";
import { buildDemoInvitation } from "./demoInvitation";
import { mix } from "./demoImages";
import { AmbientParticles, ambientMotif, demoImageGroup } from "./AmbientParticles";

function useTemplate(slug: string, enabled = true) {
  return useQuery({
    queryKey: ["template-detail", slug],
    enabled: Boolean(slug) && enabled,
    queryFn: () => apiRequest<TemplateItem>(`/templates/${slug}`, { skipAuth: true }),
    staleTime: 5 * 60 * 1000,
  });
}

function useDemo(slug: string, enabled = true): { tpl?: TemplateItem; demo: InvitationData | null; loading: boolean; failed: boolean } {
  const { data, isLoading, error } = useTemplate(slug, enabled);
  const demo = useMemo(() => (data?.data ? buildDemoInvitation(data.data) : null), [data]);
  return { tpl: data?.data, demo, loading: isLoading, failed: Boolean(error) };
}

const useDemoOnlyHandler = () => {
  const { pushToast } = useUiStore();
  return useCallback(async () => {
    pushToast("This is a demo — responses are not saved.", "info");
  }, [pushToast]);
};

const startEditing = (navigate: ReturnType<typeof useNavigate>, slug: string) =>
  navigate(`/edit?template=${encodeURIComponent(slug)}`);

/* ------------------------------------------------------------------ full-screen guest view */

/**
 * The template exactly as a guest sees it — envelope first, full screen, no site chrome.
 * Rendered in a portal on top of the current page; Esc, ✕ and the browser Back button close it.
 */
export const FullscreenDemo: React.FC<{ slug: string; onClose: () => void; onUse?: () => void; asPage?: boolean }> = ({
  slug,
  onClose,
  onUse,
  asPage,
}) => {
  const navigate = useNavigate();
  const { tpl, demo, loading, failed } = useDemo(slug);
  const demoOnly = useDemoOnlyHandler();
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && dismissRef.current();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  // Overlay mode: an extra history entry lets the phone's Back button close the preview.
  useEffect(() => {
    if (asPage) return;
    window.history.pushState({ templateDemo: slug }, "");
    const onPop = () => closeRef.current();
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [asPage, slug]);

  const close = () => {
    if (!asPage && window.history.state?.templateDemo === slug) {
      window.history.back(); // popstate runs onClose
    } else {
      onClose();
    }
  };
  const dismissRef = useRef(close);
  dismissRef.current = close;

  const primary = demo?.customisations.primary_color || tpl?.design_config?.primary_color || "#173F35";
  const accent = demo?.customisations.accent_color || "#C9A24D";
  const motif = tpl ? ambientMotif(tpl) : "petal";

  const overlay = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${tpl?.name || "Template"} preview`}
      className="fixed inset-0 z-[80] overflow-y-auto overscroll-contain"
      style={{ backgroundColor: primary }}
      data-testid="fullscreen-demo"
      data-scroll-tone="light"
    >
      <PrimaryBackdrop primary={primary} accent={accent} className="fixed" />
      <AmbientParticles motif={motif} primary={primary} accent={accent} count={24} className="fixed inset-0" />

      <div className="pointer-events-none fixed inset-x-0 top-0 z-[90] flex items-center justify-between gap-2 p-3 sm:p-4">
        <button
          type="button"
          onClick={close}
          aria-label="Close preview"
          className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-white/15 px-3.5 py-2 text-xs font-semibold text-white shadow-lg backdrop-blur-md hover:bg-white/25"
        >
          <X className="h-4 w-4" /> Close
        </button>
        <span className="pointer-events-auto hidden rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[11px] font-medium uppercase tracking-[0.2em] text-white/90 backdrop-blur-md sm:inline">
          Demo · {tpl?.name}
        </span>
        <button
          type="button"
          onClick={() => (onUse ? onUse() : startEditing(navigate, slug))}
          className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-semibold shadow-lg hover:bg-white/90"
          style={{ color: primary }}
        >
          <Plus className="h-4 w-4" /> Use this template
        </button>
      </div>

      <div className="relative mx-auto flex min-h-full w-full max-w-[480px] flex-col justify-center sm:py-16">
        {loading && <div className="m-6 h-[70vh] animate-pulse rounded-3xl bg-white/20" />}
        {failed && <p className="p-10 text-center text-sm text-white">This demo could not be loaded.</p>}
        {demo && (
          <div className="overflow-hidden shadow-[0_30px_80px_-20px_rgba(0,0,0,0.55)] sm:rounded-[2rem] sm:ring-1 sm:ring-white/20">
            <ConfigurableInvitationView invitation={demo} isPublicLive onSubmitRsvp={demoOnly} onSubmitWish={demoOnly} />
          </div>
        )}
        {tpl && <PhotoCredits group={demoImageGroup(tpl)} />}
      </div>

      {/* Phones: the card fills the screen, so a lighter layer also drifts over it. */}
      <AmbientParticles motif={motif} primary={primary} accent={accent} count={10} className="fixed inset-0 z-[85] sm:hidden" />
    </div>
  );

  return asPage ? overlay : createPortal(overlay, document.body);
};

/** The template's primary colour as a deep, softly lit backdrop. */
function PrimaryBackdrop({ primary, accent, className = "absolute" }: { primary: string; accent: string; className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none inset-0 ${className}`}
      style={{
        background: [
          `radial-gradient(ellipse 70% 55% at 50% 38%, ${mix(primary, "#ffffff", 0.22)} 0%, transparent 70%)`,
          `radial-gradient(circle at 12% 88%, ${mix(accent, primary, 0.55)}66 0%, transparent 45%)`,
          `linear-gradient(160deg, ${mix(primary, "#ffffff", 0.08)} 0%, ${primary} 45%, ${mix(primary, "#000000", 0.35)} 100%)`,
        ].join(", "),
      }}
    />
  );
}

interface PhotoCredit {
  file: string;
  title: string;
  author: string;
  license: string;
  source: string;
}

/** Attribution for the sample photos (Wikimedia Commons, CC0 / CC BY / CC BY-SA). */
function PhotoCredits({ group }: { group: string }) {
  const [open, setOpen] = useState(false);
  const { data } = useQuery({
    queryKey: ["demo-photo-credits"],
    enabled: open,
    staleTime: Infinity,
    queryFn: async () => (await (await fetch("/demo-photos/credits.json")).json()) as PhotoCredit[],
  });
  const rows = (data || []).filter((c) => c.file.startsWith(`${group}/`));
  return (
    <div className="relative z-[86] px-4 py-6 text-center text-[11px] text-white/70">
      <button type="button" className="underline-offset-2 hover:text-white hover:underline" onClick={() => setOpen((v) => !v)}>
        Sample photos: Wikimedia Commons · {open ? "hide credits" : "photo credits"}
      </button>
      {open && (
        <ul className="mx-auto mt-3 max-w-md space-y-1 text-left">
          {rows.map((c) => (
            <li key={c.file}>
              <a href={c.source} target="_blank" rel="noreferrer" className="hover:text-white hover:underline">
                “{c.title.replace(/\.[a-z]+$/i, "")}”
              </a>{" "}
              by {c.author} · {c.license}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ preview button */

/** "Preview" wherever templates are listed: opens the full-screen guest view on top of the current page. */
export const TemplatePreviewButton: React.FC<{
  slug: string;
  name: string;
  onUse?: () => void;
  variant?: "ghost" | "outline" | "primary";
  size?: "sm" | "md";
  className?: string;
  label?: string;
}> = ({ slug, name, onUse, variant = "ghost", size = "sm", className, label = "Preview" }) => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        variant={variant}
        size={size}
        className={`whitespace-nowrap ${className || ""}`}
        onClick={(e: React.MouseEvent) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen(true);
        }}
        aria-label={`Preview ${name} demo`}
      >
        <Eye className="h-3.5 w-3.5" /> {label}
      </Button>
      {open && <FullscreenDemo slug={slug} onClose={() => setOpen(false)} onUse={onUse} />}
    </>
  );
};

/* ------------------------------------------------------------------ quick view */

const FEATURES: { icon: React.ElementType; label: string }[] = [
  { icon: PenLine, label: "Customisable content" },
  { icon: MapPin, label: "Google Maps directions" },
  { icon: UserCheck, label: "Guest name on envelope" },
  { icon: Users, label: "RSVP & guest list" },
  { icon: ImageIcon, label: "Photo gallery" },
  { icon: Globe, label: "Multiple languages" },
  { icon: MessageCircle, label: "Guest wishes" },
  { icon: Gift, label: "Gift box & QR" },
  { icon: Music, label: "Background music" },
  { icon: Share2, label: "Link & QR sharing" },
];

/* ------------------------------------------------------------------ framed demo (iframe) */

/**
 * The demo inside a phone or desktop frame. It runs in an iframe so the invitation lays itself out for the frame's
 * width — a 380px phone frame gets phone typography even on a large monitor.
 */
export const DemoFrame: React.FC<{
  slug: string;
  envelope?: boolean;
  autoScroll?: boolean;
  className?: string;
  style?: React.CSSProperties;
  title?: string;
}> = ({ slug, envelope = false, autoScroll = false, className = "", style, title }) => {
  const ref = useRef<HTMLIFrameElement>(null);
  const [loaded, setLoaded] = useState(false);
  useIframeAutoScroll(ref, autoScroll && loaded);
  return (
    <div className={`relative overflow-hidden bg-white ${className}`} style={style}>
      {!loaded && <div className="absolute inset-0 animate-pulse bg-ivory-warm" />}
      <iframe
        ref={ref}
        src={`/templates/${encodeURIComponent(slug)}/demo?embed=1${envelope ? "&envelope=1" : ""}`}
        title={title || "Template demo"}
        className="block h-full w-full border-0"
        onLoad={() => setLoaded(true)}
        data-testid="template-demo-iframe"
      />
    </div>
  );
};

/** Slowly scrolls the iframe's page top to bottom and loops; pauses while the visitor hovers, touches or scrolls. */
function useIframeAutoScroll(ref: React.RefObject<HTMLIFrameElement>, active: boolean) {
  useEffect(() => {
    const frame = ref.current;
    const win = frame?.contentWindow;
    if (!frame || !win || !active) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    let paused = false;
    let raf = 0;
    let pos = 0;
    let waitUntil = performance.now() + 1800;
    const pause = () => (paused = true);
    const resume = () => {
      paused = false;
      pos = win.scrollY;
      waitUntil = performance.now() + 1200;
    };
    frame.addEventListener("mouseenter", pause);
    frame.addEventListener("mouseleave", resume);
    win.addEventListener("touchstart", pause, { passive: true });
    win.addEventListener("wheel", pause, { passive: true });
    const step = (t: number) => {
      const doc = win.document.scrollingElement;
      if (doc && !paused && t > waitUntil) {
        if (win.scrollY + win.innerHeight >= doc.scrollHeight - 2) {
          win.scrollTo({ top: 0, behavior: "smooth" });
          pos = 0;
          waitUntil = t + 2500;
        } else {
          pos += 0.7;
          win.scrollTo(0, pos);
        }
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf);
      frame.removeEventListener("mouseenter", pause);
      frame.removeEventListener("mouseleave", resume);
      win.removeEventListener("touchstart", pause);
      win.removeEventListener("wheel", pause);
    };
  }, [ref, active]);
}

/** What the iframe loads: just the invitation, no site chrome. */
const EmbeddedDemo: React.FC<{ slug: string; envelope: boolean }> = ({ slug, envelope }) => {
  const { demo, failed } = useDemo(slug);
  const demoOnly = useDemoOnlyHandler();
  useEffect(() => {
    // Always open at the top, never at a restored scroll position.
    if ("scrollRestoration" in window.history) window.history.scrollRestoration = "manual";
    window.scrollTo(0, 0);
    const el = document.documentElement;
    el.style.scrollbarWidth = "none";
    return () => {
      el.style.scrollbarWidth = "";
    };
  }, []);
  if (failed) return <p className="p-6 text-center text-sm">This demo could not be loaded.</p>;
  if (!demo) return <div className="h-screen animate-pulse bg-ivory-warm" />;
  return <ConfigurableInvitationView invitation={demo} isPublicLive={envelope} onSubmitRsvp={demoOnly} onSubmitWish={demoOnly} />;
};

/* ------------------------------------------------------------------ device preview */

type DeviceKey = "mobile" | "tablet" | "desktop";

const DEVICES: Record<DeviceKey, { w: number; h: number; label: string; icon: React.ElementType; pad: number; top: number }> = {
  mobile: { w: 390, h: 844, label: "Mobile", icon: Smartphone, pad: 12, top: 12 },
  tablet: { w: 820, h: 1180, label: "Tablet", icon: TabletIcon, pad: 16, top: 16 },
  desktop: { w: 1440, h: 900, label: "Desktop", icon: Monitor, pad: 1, top: 34 },
};

/** Watches an element's size. */
function useSize(ref: React.RefObject<HTMLElement>) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    update();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return size;
}

/**
 * The demo exactly as it looks on a real phone, tablet or desktop screen: rendered at that device's true size
 * (390×844, 820×1180, 1440×900) and scaled down to fit the space available.
 */
export const DevicePreview: React.FC<{
  slug: string;
  envelope?: boolean;
  autoScroll?: boolean;
  title?: string;
  tone?: "dark" | "light";
  extra?: React.ReactNode;
  className?: string;
}> = ({ slug, envelope = false, autoScroll = false, title, tone = "dark", extra, className = "" }) => {
  const [device, setDevice] = useState<DeviceKey>("mobile");
  const stageRef = useRef<HTMLDivElement>(null);
  const stage = useSize(stageRef);
  const d = DEVICES[device];
  const outerW = d.w + d.pad * 2;
  const outerH = d.h + d.top + d.pad;
  const scale = stage.w && stage.h ? Math.min(stage.w / outerW, stage.h / outerH, 1) : 0;
  const pill = tone === "dark" ? "bg-white/15 text-white" : "bg-forest/5 text-forest";

  return (
    <div className={`flex min-h-0 flex-col gap-3 ${className}`}>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <div role="tablist" aria-label="Preview device" className={`inline-flex rounded-full p-1 backdrop-blur ${pill}`}>
          {(Object.keys(DEVICES) as DeviceKey[]).map((k) => {
            const { icon: Icon, label } = DEVICES[k];
            const active = k === device;
            return (
              <button
                key={k}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={`${label} view`}
                onClick={() => setDevice(k)}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                  active ? "bg-white text-forest shadow" : "opacity-80 hover:opacity-100"
                }`}
              >
                <Icon className="h-3.5 w-3.5" /> {label}
              </button>
            );
          })}
        </div>
        {extra}
      </div>

      <div ref={stageRef} className="relative min-h-0 flex-1" data-testid="device-stage">
        {scale > 0 && (
          <div
            className="absolute left-1/2 top-1/2"
            style={{ width: outerW, height: outerH, transform: `translate(-50%, -50%) scale(${scale})`, transformOrigin: "center" }}
            data-testid="template-demo-frame"
            data-device={device}
          >
            <div
              className={`relative h-full w-full overflow-hidden shadow-[0_30px_80px_-20px_rgba(0,0,0,0.6)] ${
                device === "mobile" ? "rounded-[54px] bg-[#111]" : device === "tablet" ? "rounded-[40px] bg-[#1a1a1a]" : "rounded-xl bg-[#e9e6df]"
              }`}
              style={{ padding: `${d.top}px ${d.pad}px ${d.pad}px` }}
            >
              {device === "desktop" && (
                <div className="absolute inset-x-0 top-0 flex h-[34px] items-center gap-2 px-4">
                  <span className="h-3 w-3 rounded-full bg-[#ff5f57]" />
                  <span className="h-3 w-3 rounded-full bg-[#febc2e]" />
                  <span className="h-3 w-3 rounded-full bg-[#28c840]" />
                  <span className="mx-auto rounded-md bg-white/80 px-24 py-1 text-[11px] text-charcoal/50">your-wedding.invite</span>
                </div>
              )}
              <DemoFrame
                key={`${slug}-${device}`}
                slug={slug}
                envelope={envelope}
                autoScroll={autoScroll}
                title={title}
                className={device === "mobile" ? "h-full w-full rounded-[42px]" : device === "tablet" ? "h-full w-full rounded-[24px]" : "h-full w-full rounded-b-lg"}
              />
              {device === "mobile" && (
                <span className="pointer-events-none absolute left-1/2 top-[22px] h-[30px] w-[110px] -translate-x-1/2 rounded-full bg-[#111]" />
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ embedded demo (detail page) */

export const TemplateDemoView: React.FC<{ slug: string; scrollHeight?: string }> = ({ slug, scrollHeight }) => {
  const { tpl, demo, loading, failed } = useDemo(slug);
  const [fullscreen, setFullscreen] = useState(false);

  if (loading) return <div className="h-[60vh] animate-pulse rounded-2xl bg-ivory-warm" />;
  if (failed || !demo) return <p className="p-6 text-center text-sm text-charcoal/70">This demo could not be loaded. Please try again.</p>;
  const primary = demo.customisations.primary_color || "#173F35";
  const accent = demo.customisations.accent_color || "#C9A24D";

  return (
    <div className="relative overflow-hidden rounded-2xl p-3 sm:p-5" style={{ backgroundColor: primary, height: scrollHeight || "760px" }}>
      <PrimaryBackdrop primary={primary} accent={accent} />
      {tpl && <AmbientParticles motif={ambientMotif(tpl)} primary={primary} accent={accent} count={16} className="absolute inset-0 z-10" />}
      <DevicePreview
        slug={slug}
        envelope
        title={`${tpl?.name || "Template"} demo`}
        className="relative z-[11] h-full"
        extra={
          <button
            type="button"
            onClick={() => setFullscreen(true)}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-white/15 px-3 py-2 text-xs font-semibold text-white backdrop-blur hover:bg-white/25"
          >
            <Maximize2 className="h-3.5 w-3.5" /> Full screen
          </button>
        }
      />
      {fullscreen && <FullscreenDemo slug={slug} onClose={() => setFullscreen(false)} />}
    </div>
  );
};

/**
 * Card click anywhere templates are listed: the live demo on a phone, tablet or desktop on one side, details and
 * actions on the other. On phones it fills the screen with a Back button. "Preview" closes it and opens the
 * full-screen guest view.
 */
export const TemplateQuickView: React.FC<{ slug: string; onClose: () => void; onUse?: () => void; priceLabel?: string }> = ({
  slug,
  onClose,
  onUse,
  priceLabel,
}) => {
  const navigate = useNavigate();
  const { tpl, demo } = useDemo(slug);
  const [fullscreen, setFullscreen] = useState(false);
  const detailsRef = useRef<HTMLDivElement>(null);
  const primary = demo?.customisations.primary_color || tpl?.design_config?.primary_color || "#173F35";
  const accent = demo?.customisations.accent_color || "#C9A24D";

  // Every template opens at the top.
  useEffect(() => {
    if (detailsRef.current) detailsRef.current.scrollTop = 0;
  }, [slug]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !fullscreen && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose, fullscreen]);

  const use = () => (onUse ? onUse() : startEditing(navigate, slug));
  const price = priceLabel ?? (tpl ? (tpl.is_premium ? formatMoneyMinor(tpl.price_minor, tpl.currency) : "Free") : undefined);
  const tags = [tpl?.style, tpl?.color, tpl?.religion && tpl.religion !== "Secular" ? tpl.religion : null, tpl?.state || (tpl?.country !== "International" ? tpl?.country : null), tpl?.category_name]
    .filter((x, i, arr): x is string => Boolean(x) && arr.indexOf(x) === i);

  // Preview replaces the popup; closing the full-screen view returns to the page underneath.
  if (fullscreen) return <FullscreenDemo slug={slug} onClose={onClose} onUse={use} />;

  const actions = (
    <div className="space-y-2 border-t border-gold/20 bg-ivory-paper px-4 py-3 sm:px-6">
      <div className="grid grid-cols-2 gap-3">
        <Button variant="outline" className="whitespace-nowrap" onClick={() => setFullscreen(true)}>
          <Eye className="h-4 w-4" /> Preview
        </Button>
        <Button className="whitespace-nowrap" onClick={use}>
          <Plus className="h-4 w-4" /> Use this template
        </Button>
      </div>
      <Link to={`/templates/${slug}`} onClick={onClose} className="block text-center text-xs font-medium text-forest underline">
        View full template details
      </Link>
    </div>
  );

  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-charcoal/55 backdrop-blur-sm md:p-6" onClick={onClose} data-testid="template-quick-view">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${tpl?.name || "Template"} details`}
        className="relative flex h-[100dvh] w-full flex-col overflow-hidden bg-ivory-paper shadow-2xl md:h-[min(92vh,880px)] md:max-w-6xl md:flex-row md:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Phones: a header with Back, so there is always a way out. */}
        <div className="flex shrink-0 items-center gap-2 border-b border-gold/20 bg-ivory-paper px-2 py-2 md:hidden">
          <button type="button" onClick={onClose} className="inline-flex items-center gap-1 rounded-full px-3 py-2 text-sm font-semibold text-forest hover:bg-forest/5">
            <ArrowLeft className="h-4 w-4" /> Back
          </button>
          <span className="min-w-0 flex-1 truncate text-right pr-2 font-serif text-base font-semibold text-forest">{tpl?.name}</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-3 top-3 z-20 hidden rounded-full bg-white/90 p-2 text-charcoal shadow hover:text-forest md:block"
        >
          <X className="h-4 w-4" />
        </button>

        <div ref={detailsRef} className="flex min-h-0 flex-1 flex-col overflow-y-auto md:flex-row md:overflow-hidden">
          <div className="relative flex h-[74dvh] shrink-0 flex-col overflow-hidden p-3 md:h-auto md:w-[54%] md:p-5" style={{ backgroundColor: primary }}>
            <PrimaryBackdrop primary={primary} accent={accent} />
            {tpl && <AmbientParticles motif={ambientMotif(tpl)} primary={primary} accent={accent} count={14} className="absolute inset-0 z-10" />}
            <DevicePreview key={slug} slug={slug} autoScroll title={`${tpl?.name || "Template"} sample`} className="relative z-[11] flex-1" />
            <p className="relative z-[11] mt-2 text-center text-[11px] text-white/75">Hover or touch to pause · scroll to explore</p>
          </div>

          <div className="flex flex-col md:min-h-0 md:flex-1">
            <div className="flex flex-1 flex-col gap-5 p-5 sm:p-8 md:overflow-y-auto">
              <div className="md:pr-10">
                <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-gold-deep">{tpl?.category_name || "Template"}</p>
                <h2 className="mt-1 font-serif text-3xl font-semibold text-forest sm:text-4xl">{tpl?.name || "…"}</h2>
                {price && <p className="mt-1 text-sm font-semibold text-charcoal/80">{price}</p>}
                {tpl?.description && <p className="mt-3 text-sm leading-relaxed text-charcoal/80">{tpl.description}</p>}
              </div>

              {tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {tags.map((t) => (
                    <span key={t} className="rounded-full border border-gold/40 px-2.5 py-0.5 text-xs text-charcoal/80">
                      {t}
                    </span>
                  ))}
                </div>
              )}

              <div>
                <p className="mb-2 text-sm font-semibold text-forest">Features</p>
                <ul className="grid grid-cols-2 gap-x-4 gap-y-1.5">
                  {FEATURES.map(({ icon: Icon, label }) => (
                    <li key={label} className="flex items-center gap-2 text-xs text-charcoal/80">
                      <Icon className="h-3.5 w-3.5 shrink-0 text-gold-deep" /> {label}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="hidden items-center gap-4 md:flex">
                <img
                  src={`/api/v1/templates/${encodeURIComponent(slug)}/demo-qr`}
                  alt="QR code to open this demo on your phone"
                  className="h-24 w-24 rounded-xl border border-gold/30 bg-white p-1.5"
                  loading="lazy"
                />
                <p className="text-xs text-charcoal/70">Scan with your phone to see this demo exactly as your guests will.</p>
              </div>

              <p className="text-[11px] text-charcoal/60">Free to create · switch templates anytime while editing · your details replace the sample ones</p>
            </div>
            <div className="hidden md:block">{actions}</div>
          </div>
        </div>

        {/* Phones: actions stay pinned to the bottom of the screen. */}
        <div className="shrink-0 md:hidden">{actions}</div>
      </div>
    </div>,
    document.body
  );
};

/** Wraps any element so clicking it opens the template popup on the same page instead of navigating away. */
export const TemplateQuickViewTrigger: React.FC<{
  slug: string;
  name: string;
  onUse?: () => void;
  priceLabel?: string;
  className?: string;
  children: React.ReactNode;
}> = ({ slug, name, onUse, priceLabel, className, children }) => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className={className}
        aria-label={`Quick view ${name}`}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen(true);
        }}
      >
        {children}
      </button>
      {open && <TemplateQuickView key={slug} slug={slug} onClose={() => setOpen(false)} onUse={onUse} priceLabel={priceLabel} />}
    </>
  );
};

/* ------------------------------------------------------------------ shareable page */

/** /templates/:slug/demo — the same full-screen guest view, used by the QR code and shared links. */
export const TemplateDemoPage: React.FC = () => {
  const { slug = "" } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  if (params.get("embed") === "1") return <EmbeddedDemo slug={slug} envelope={params.get("envelope") === "1"} />;
  return <FullscreenDemo slug={slug} asPage onClose={() => navigate(`/templates/${slug}`)} />;
};
