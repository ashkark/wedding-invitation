import React, { useMemo, useState } from "react";
import { motion, MotionStyle, useReducedMotion } from "framer-motion";

/** Building blocks for templates whose design_config.presentation is "flagship". */

export function RevealSection({
  children,
  className,
  style,
}: {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}) {
  const reduce = useReducedMotion();
  if (typeof IntersectionObserver === "undefined") {
    // Old webviews (and jsdom) lack IntersectionObserver: show the section without the reveal.
    return (
      <section className={className} style={style}>
        {children}
      </section>
    );
  }
  return (
    <motion.section
      className={className}
      style={style as MotionStyle}
      initial={reduce ? false : { opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.section>
  );
}

export function SectionDivider({ color, leaf }: { color: string; leaf: string }) {
  return (
    <div aria-hidden="true" className="flex items-center justify-center gap-3 py-2">
      <span className="h-px w-16 sm:w-24" style={{ background: `linear-gradient(to right, transparent, ${color})` }} />
      <svg width="54" height="22" viewBox="0 0 54 22" fill="none">
        <path d="M27 11 C20 4, 12 3, 4 8" stroke={color} strokeWidth="0.9" />
        <path d="M27 11 C34 4, 42 3, 50 8" stroke={color} strokeWidth="0.9" />
        <ellipse cx="11" cy="6" rx="4" ry="1.8" transform="rotate(-25 11 6)" fill={leaf} opacity="0.85" />
        <ellipse cx="18" cy="4.4" rx="3.6" ry="1.6" transform="rotate(-8 18 4.4)" fill={leaf} opacity="0.7" />
        <ellipse cx="43" cy="6" rx="4" ry="1.8" transform="rotate(25 43 6)" fill={leaf} opacity="0.85" />
        <ellipse cx="36" cy="4.4" rx="3.6" ry="1.6" transform="rotate(8 36 4.4)" fill={leaf} opacity="0.7" />
        <path d="M27 6.5 C29.5 9, 29.5 13, 27 15.5 C24.5 13, 24.5 9, 27 6.5 Z" fill={color} />
      </svg>
      <span className="h-px w-16 sm:w-24" style={{ background: `linear-gradient(to left, transparent, ${color})` }} />
    </div>
  );
}

export function SectionTitle({ children, color, font }: { children: React.ReactNode; color: string; font: string }) {
  return (
    <p className="text-center text-[11px] font-medium uppercase tracking-[0.42em]" style={{ color, fontFamily: font }}>
      {children}
    </p>
  );
}

export function FallingPetals({ color, count = 9 }: { color: string; count?: number }) {
  const reduce = useReducedMotion();
  const petals = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        left: (i * 97) % 100,
        delay: (i * 1.7) % 9,
        duration: 13 + ((i * 5) % 7),
        size: 7 + ((i * 3) % 6),
        drift: i % 2 ? 40 : -40,
      })),
    [count]
  );
  if (reduce) return null;
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
      {petals.map((p, i) => (
        <motion.span
          key={i}
          className="absolute top-0 block rounded-[60%_0_60%_0]"
          style={{ left: `${p.left}%`, width: p.size, height: p.size * 0.8, backgroundColor: color, opacity: 0.55 }}
          initial={{ y: -20, x: 0, rotate: 0 }}
          animate={{ y: ["0vh", "105vh"], x: [0, p.drift, 0], rotate: [0, 200, 360] }}
          transition={{ duration: p.duration, delay: p.delay, repeat: Infinity, ease: "linear" }}
        />
      ))}
    </div>
  );
}

interface EnvelopeProps {
  primary: string;
  accent: string;
  bg: string;
  secondary: string;
  text: string;
  headingFont: string;
  scriptFont: string;
  bodyFont: string;
  greeting: string;
  firstName: string;
  secondName: string;
  dateLabel: string;
  guestLine?: string | null;
  backgroundUrl?: string;
  onOpened: () => void;
}

/** Envelope that opens its flap, lifts the card out and then reveals the invitation. */
export function FlagshipEnvelope(props: EnvelopeProps) {
  const { primary, accent, bg, secondary, text, headingFont, scriptFont, bodyFont } = props;
  const [stage, setStage] = useState<"closed" | "opening" | "lifting">("closed");
  const reduce = useReducedMotion();

  const open = () => {
    if (stage !== "closed") return;
    if (reduce) {
      props.onOpened();
      return;
    }
    setStage("opening");
    window.setTimeout(() => setStage("lifting"), 650);
    window.setTimeout(() => props.onOpened(), 1700);
  };

  return (
    <div
      className="relative flex min-h-[600px] flex-col items-center justify-center overflow-hidden rounded-3xl px-4 py-10 text-center shadow-xl"
      style={{
        backgroundColor: bg,
        color: text,
        fontFamily: bodyFont,
        backgroundImage: props.backgroundUrl ? `url(${props.backgroundUrl})` : undefined,
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      <FallingPetals color={accent} count={7} />
      <motion.p
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: stage === "closed" ? 1 : 0, y: 0 }}
        className="relative z-10 mb-6 text-[11px] uppercase tracking-[0.42em]"
        style={{ color: primary }}
      >
        {props.guestLine || props.greeting}
      </motion.p>

      <div className="relative z-10 w-[300px] sm:w-[340px]" style={{ perspective: 900 }}>
        {/* Card that slides out of the envelope */}
        <motion.div
          className="absolute inset-x-4 top-3 z-10 rounded-xl border px-4 py-6 shadow-md"
          style={{ backgroundColor: "#FFFDF8", borderColor: `${accent}88` }}
          initial={false}
          animate={stage === "lifting" ? { y: -150, opacity: 1 } : { y: 0, opacity: stage === "closed" ? 0 : 1 }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        >
          <p style={{ fontFamily: scriptFont, color: primary }} className="text-3xl leading-tight">
            {props.firstName} <span style={{ color: accent }}>&</span> {props.secondName}
          </p>
          <p className="mt-2 text-[11px] uppercase tracking-[0.3em]" style={{ color: primary, fontFamily: headingFont }}>
            {props.dateLabel}
          </p>
        </motion.div>

        {/* Envelope body */}
        <div
          className="relative z-20 h-[200px] w-full rounded-b-lg border sm:h-[220px]"
          style={{ backgroundColor: secondary, borderColor: `${accent}66`, boxShadow: "0 18px 40px -18px rgba(40,30,20,0.35)" }}
        >
          <svg className="absolute inset-0 h-full w-full" viewBox="0 0 340 220" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 220 L170 112 L340 220" fill={`${accent}14`} stroke={`${accent}88`} strokeWidth="1" />
            <path d="M0 0 L150 120 M340 0 L190 120" stroke={`${accent}55`} strokeWidth="1" />
          </svg>
          <div className="absolute inset-x-0 bottom-5 text-center">
            <p style={{ fontFamily: scriptFont, color: primary }} className="text-2xl">
              {props.firstName} & {props.secondName}
            </p>
          </div>
        </div>

        {/* Flap */}
        <motion.div
          className="absolute inset-x-0 top-0 z-30 origin-top"
          initial={false}
          animate={{ rotateX: stage === "closed" ? 0 : 180, zIndex: stage === "lifting" ? 0 : 30 }}
          transition={{ duration: 0.65, ease: "easeInOut" }}
          style={{ transformStyle: "preserve-3d" }}
        >
          <svg viewBox="0 0 340 130" className="block w-full" aria-hidden="true">
            <path d="M0 0 H340 L184 122 Q170 132 156 122 Z" fill={secondary} stroke={`${accent}88`} strokeWidth="1" />
          </svg>
        </motion.div>

        {/* Wax seal button */}
        <motion.button
          type="button"
          onClick={open}
          aria-label="Open invitation"
          className="absolute left-1/2 top-[76px] z-40 flex h-16 w-16 items-center justify-center rounded-full shadow-lg sm:top-[88px]"
          style={{ x: "-50%", backgroundColor: primary, color: bg, border: `2px solid ${accent}` }}
          animate={stage === "closed" ? { scale: [1, 1.06, 1] } : { scale: 0.4, opacity: 0 }}
          transition={stage === "closed" ? { duration: 2.4, repeat: Infinity } : { duration: 0.35 }}
        >
          <svg width="26" height="24" viewBox="0 0 32 29" aria-hidden="true">
            <path
              d="M16 28 C6 20 1 14 1 8.5 1 4 4.5 1 8.6 1 11.6 1 14.4 2.8 16 5.4 17.6 2.8 20.4 1 23.4 1 27.5 1 31 4 31 8.5 31 14 26 20 16 28 Z"
              fill="none"
              stroke={accent}
              strokeWidth="2"
            />
          </svg>
        </motion.button>
      </div>

      <motion.button
        type="button"
        onClick={open}
        className="relative z-10 mt-10 rounded-full border px-7 py-2.5 text-xs font-semibold uppercase tracking-[0.3em]"
        style={{ borderColor: primary, color: primary, backgroundColor: `${bg}CC` }}
        animate={{ opacity: stage === "closed" ? 1 : 0 }}
      >
        Open Invitation
      </motion.button>
    </div>
  );
}

/** A page section: plain for standard templates, revealed on scroll with a divider for flagship ones. */
export function InvitationSection({
  flagship,
  divider,
  children,
  className,
  style,
}: {
  flagship: boolean;
  divider?: { color: string; leaf: string } | null;
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}) {
  if (!flagship) {
    return (
      <section className={className} style={style}>
        {children}
      </section>
    );
  }
  return (
    <RevealSection className={`relative z-[1] ${className || ""}`} style={style}>
      {divider && <SectionDivider color={divider.color} leaf={divider.leaf} />}
      {children}
    </RevealSection>
  );
}
