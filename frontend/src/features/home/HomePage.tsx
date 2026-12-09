import React from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { ArrowRight, Play, Sparkles, Check, MapPin, ShieldCheck, Globe, HeartHandshake } from "lucide-react";
import { apiRequest } from "@/services/apiClient";
import { TemplateItem, VideoTemplateItem } from "@/types/api";
import { useUiStore } from "@/stores/uiStore";
import { formatMoneyMinor, t } from "@/utils/i18n";
import { Badge, Button, Card } from "@/components/ui/DesignSystem";
import { TemplatePreviewButton, TemplateQuickViewTrigger } from "@/features/templates/demo/TemplateDemo";

const CULTURES = [
  { label: "Kerala Traditional", query: "state=Kerala", tag: "Kasavu & Mural" },
  { label: "Tamil & Telugu", query: "region=South+India", tag: "Kanchipuram & Pelli" },
  { label: "Royal North Indian", query: "region=North+India", tag: "Rajwada & Mughal" },
  { label: "Western Editorial", query: "country=France", tag: "Chateau & Minimal" },
];

const RELIGIONS = ["Hindu", "Muslim", "Christian", "Sikh", "Buddhist", "Jain", "Interfaith", "Secular"];
const INDIAN_STATES = [
  "Kerala", "Tamil Nadu", "Karnataka", "Andhra Pradesh", "Telangana",
  "Rajasthan", "Punjab", "Maharashtra", "Gujarat", "West Bengal", "Goa", "Assam", "Odisha",
];
const WEDDING_STYLES = [
  "Royal", "Minimal", "Floral", "Watercolour", "Botanical", "Art Deco", "Gold Foil", "Handcrafted", "Vintage",
];

export const HomePage: React.FC = () => {
  const { siteLang, currency } = useUiStore();

  const { data: cms } = useQuery({
    queryKey: ["cms-homepage"],
    queryFn: () => apiRequest<any>("/cms/homepage", { skipAuth: true }),
  });

  const { data: featuredTemplates } = useQuery({
    queryKey: ["featured-templates"],
    queryFn: () => apiRequest<TemplateItem[]>("/templates/featured?limit=8", { skipAuth: true }),
  });

  const { data: featuredVideos } = useQuery({
    queryKey: ["featured-videos"],
    queryFn: () => apiRequest<VideoTemplateItem[]>("/videos?featured=true", { skipAuth: true }),
  });

  const sections = cms?.data?.sections || {};
  const plans = cms?.data?.pricing_plans || [];
  const testimonials = sections.testimonials?.content?.items || [];
  const faqs = sections.faqs?.content?.items || [];
  const steps = sections.how_it_works?.content?.steps || [];
  const highlights = sections.why_choose?.content?.highlights || [];

  return (
    <div className="space-y-24 pb-24">
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden border-b border-gold/25 bg-gradient-to-b from-ivory-paper via-ivory to-ivory-warm pt-14 pb-20">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="lg:col-span-7 space-y-6"
          >
            <Badge variant="gold">
              <Sparkles className="mr-1.5 h-3.5 w-3.5" /> Kerala Heritage · Pan-Indian · International Luxury
            </Badge>
            <h1 className="font-serif text-5xl font-semibold leading-[1.08] text-forest sm:text-6xl">
              {sections.hero?.title || t(siteLang, "heroTitle")}
            </h1>
            <p className="max-w-xl text-lg leading-relaxed text-charcoal/75">
              {sections.hero?.subtitle || t(siteLang, "heroSub")}
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link to="/templates">
                <Button size="lg">
                  {t(siteLang, "createInvite")} <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/videos">
                <Button variant="outline" size="lg">
                  <Play className="h-4 w-4" /> {t(siteLang, "exploreVideos")}
                </Button>
              </Link>
            </div>
            <div className="flex flex-wrap gap-6 pt-4 text-xs font-medium text-charcoal/70">
              <span>105+ Original Cultural Templates</span>
              <span>• Unlimited Multi-Event RSVPs</span>
              <span>• Handcrafted Studio Wedding Films</span>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7 }}
            className="lg:col-span-5"
          >
            <div className="relative mx-auto max-w-md rounded-3xl border border-gold/40 bg-forest p-5 shadow-2xl">
              <div className="grid grid-cols-2 gap-3">
                {(featuredTemplates?.data || []).slice(0, 2).map((tpl) => (
                  <div key={tpl.id} className="group relative overflow-hidden rounded-2xl border border-gold/30 bg-ivory-paper">
                    <TemplateQuickViewTrigger slug={tpl.slug} name={tpl.name} className="block w-full">
                      <img src={tpl.thumbnail_url} alt={tpl.name} className="h-64 w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                    </TemplateQuickViewTrigger>
                    <TemplatePreviewButton slug={tpl.slug} name={tpl.name} variant="primary" className="absolute bottom-2 left-1/2 -translate-x-1/2 shadow-md" />
                  </div>
                ))}
              </div>
              <div className="mt-4 flex items-center justify-between rounded-2xl bg-ivory/10 px-4 py-3 text-ivory backdrop-blur-sm">
                <div>
                  <p className="font-serif text-lg font-medium text-gold">Live Interactive Preview</p>
                  <p className="text-xs text-ivory/75">Switch themes anytime without losing details</p>
                </div>
                <Link to="/templates" className="rounded-full bg-gold px-3.5 py-1.5 text-xs font-semibold text-charcoal">
                  Explore 105+
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 2. POPULAR INVITATION TEMPLATES */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-deep">Curated Atelier</p>
            <h2 className="font-serif text-4xl font-semibold text-forest">Popular Invitation Templates</h2>
          </div>
          <Link to="/templates">
            <Button variant="outline" size="sm">View All 105+ Designs <ArrowRight className="h-3.5 w-3.5" /></Button>
          </Link>
        </div>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {(featuredTemplates?.data || []).slice(0, 8).map((tpl) => (
            <Card key={tpl.id} className="group overflow-hidden p-0">
              <TemplateQuickViewTrigger slug={tpl.slug} name={tpl.name} className="block w-full overflow-hidden bg-ivory-warm">
                <img src={tpl.thumbnail_url} alt={tpl.name} className="h-72 w-full object-cover transition-transform duration-500 group-hover:scale-105" loading="lazy" />
              </TemplateQuickViewTrigger>
              <div className="p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant={tpl.is_premium ? "gold" : "sage"}>
                    {tpl.is_premium ? formatMoneyMinor(tpl.price_minor, tpl.currency, currency) : "Free"}
                  </Badge>
                  <span className="text-[11px] text-charcoal/60">{tpl.state || tpl.country}</span>
                </div>
                <h3 className="font-serif text-xl font-semibold text-forest truncate">{tpl.name}</h3>
                <p className="text-xs text-charcoal/70">{tpl.category_name}</p>
                <TemplatePreviewButton slug={tpl.slug} name={tpl.name} variant="outline" className="w-full" label="Preview demo" />
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* 3. BROWSE BY WEDDING CULTURE */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-deep">Cultural Authenticity</p>
          <h2 className="font-serif text-4xl font-semibold text-forest">Browse by Wedding Culture</h2>
        </div>
        <div className="grid gap-5 md:grid-cols-4">
          {CULTURES.map((c) => (
            <Link key={c.label} to={`/templates?${c.query}`} className="editorial-card p-6 hover:-translate-y-1">
              <Badge variant="sage">{c.tag}</Badge>
              <h3 className="mt-4 font-serif text-2xl font-semibold text-forest">{c.label}</h3>
              <p className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-gold-deep">
                Explore Collection <ArrowRight className="h-3.5 w-3.5" />
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* 4, 5, 6. BROWSE BY RELIGION, INDIAN STATE, WEDDING STYLE */}
      <section className="border-y border-gold/20 bg-ivory-paper py-16">
        <div className="mx-auto max-w-7xl space-y-12 px-4 sm:px-6 lg:px-8">
          <div>
            <h2 className="font-serif text-3xl font-semibold text-forest mb-4">Browse by Religion & Tradition</h2>
            <p className="text-sm text-charcoal/70 mb-5">Culturally respectful sacred motifs crafted strictly within each faith's visual heritage.</p>
            <div className="flex flex-wrap gap-2.5">
              {RELIGIONS.map((rel) => (
                <Link key={rel} to={`/templates?religion=${encodeURIComponent(rel)}`} className="rounded-full border border-forest/25 bg-white px-4 py-2 text-sm font-medium text-forest hover:bg-forest hover:text-ivory transition-colors">
                  {rel}
                </Link>
              ))}
            </div>
          </div>

          <div>
            <h2 className="font-serif text-3xl font-semibold text-forest mb-4">Browse by Indian State</h2>
            <div className="flex flex-wrap gap-2.5">
              {INDIAN_STATES.map((st) => (
                <Link key={st} to={`/templates?state=${encodeURIComponent(st)}`} className="rounded-full border border-gold/40 bg-ivory px-4 py-2 text-sm text-charcoal hover:border-forest hover:bg-forest hover:text-ivory transition-colors">
                  <MapPin className="mr-1 inline h-3.5 w-3.5 text-gold-deep" />{st}
                </Link>
              ))}
            </div>
          </div>

          <div>
            <h2 className="font-serif text-3xl font-semibold text-forest mb-4">Browse by Design Style</h2>
            <div className="flex flex-wrap gap-2.5">
              {WEDDING_STYLES.map((st) => (
                <Link key={st} to={`/templates?style=${encodeURIComponent(st)}`} className="rounded-full bg-sage-soft/60 px-4 py-2 text-sm font-medium text-forest hover:bg-forest hover:text-ivory transition-colors">
                  {st}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 7. WEDDING VIDEO COLLECTIONS */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-deep">Bespoke Motion Studio</p>
            <h2 className="font-serif text-4xl font-semibold text-forest">Wedding Video Collections</h2>
            <p className="mt-1 text-sm text-charcoal/70">Handcrafted personally by our studio editors from your photos, music & story.</p>
          </div>
          <Link to="/videos">
            <Button variant="outline" size="sm">Explore All Video Concepts <ArrowRight className="h-3.5 w-3.5" /></Button>
          </Link>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {(featuredVideos?.data || []).slice(0, 3).map((vid) => (
            <Card key={vid.id} className="overflow-hidden p-0">
              <div className="relative bg-forest">
                <img src={vid.thumbnail_url} alt={vid.title} className="h-52 w-full object-cover" />
                <span className="absolute top-3 right-3 rounded-full bg-charcoal/75 px-2.5 py-1 text-[11px] font-medium text-ivory">
                  {vid.duration_seconds}s · {vid.resolution}
                </span>
              </div>
              <div className="p-5 space-y-2">
                <span className="text-xs font-medium text-gold-deep">{vid.category_name}</span>
                <h3 className="font-serif text-2xl font-semibold text-forest">{vid.title}</h3>
                <p className="text-xs text-charcoal/70 line-clamp-2">{vid.description}</p>
                <div className="pt-2 flex items-center justify-between">
                  <span className="text-sm font-semibold text-forest">
                    From {formatMoneyMinor(vid.starting_price_minor, vid.currency, currency)}
                  </span>
                  <Link to={`/videos/${vid.slug}/order`}>
                    <Button size="sm">Customize Video</Button>
                  </Link>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* 8. HOW INVITATION CREATION WORKS */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 text-center">
          <h2 className="font-serif text-4xl font-semibold text-forest">How Invitation Creation Works</h2>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {(steps.length ? steps : [
            { step: "01", title: "Choose Your Cultural Aesthetic", desc: "Browse 105+ templates across Kerala, Pan-Indian, Religious, and Western styles." },
            { step: "02", title: "Personalise Live Without Design Skills", desc: "Enter couple details, multi-day ceremonies, venue maps, music, and photo galleries." },
            { step: "03", title: "Share Links & Track RSVPs", desc: "Send personalized WhatsApp invite links and track guest headcounts in real time." },
          ]).map((s: any) => (
            <Card key={s.step} className="space-y-3">
              <span className="font-serif text-4xl font-bold text-gold">{s.step}</span>
              <h3 className="font-serif text-2xl font-semibold text-forest">{s.title}</h3>
              <p className="text-sm text-charcoal/75 leading-relaxed">{s.desc}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* 9. WHY CHOOSE OUR PLATFORM */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-forest p-8 text-ivory sm:p-12">
          <div className="grid gap-10 lg:grid-cols-2 items-center">
            <div className="space-y-4">
              <Badge variant="gold">Studio Craft + SaaS Precision</Badge>
              <h2 className="font-serif text-4xl font-semibold">Why Choose Pranaya Studio</h2>
              <p className="text-sm text-ivory/80 leading-relaxed">
                Designed for multi-event Indian & international weddings with zero clutter, private photo protection, and instant template switching.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {(highlights.length ? highlights : [
                "Switch templates anytime without losing content",
                "Unlimited events with per-event Google Maps & RSVP",
                "Private signed-URL protection for family photos",
                "Dedicated video production artists & revision flow",
              ]).map((h: string, idx: number) => (
                <div key={idx} className="rounded-2xl border border-gold/30 bg-ivory/10 p-4 text-sm flex gap-3">
                  <ShieldCheck className="h-5 w-5 shrink-0 text-gold" />
                  <span>{h}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 10. CUSTOMER TESTIMONIALS */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h2 className="font-serif text-4xl font-semibold text-forest text-center mb-10">Customer Testimonials</h2>
        <div className="grid gap-6 md:grid-cols-3">
          {testimonials.map((tm: any, idx: number) => (
            <Card key={idx} className="space-y-3">
              <HeartHandshake className="h-6 w-6 text-gold" />
              <p className="font-serif text-xl italic text-charcoal">"{tm.quote}"</p>
              <div className="pt-2 border-t border-gold/20 text-xs">
                <strong className="text-forest">{tm.couple}</strong> · <span className="text-charcoal/60">{tm.location}</span>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* 11. FREQUENTLY ASKED QUESTIONS */}
      <section className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <h2 className="font-serif text-4xl font-semibold text-forest text-center mb-8">Frequently Asked Questions</h2>
        <div className="space-y-4">
          {faqs.map((faq: any, idx: number) => (
            <Card key={idx} className="space-y-1.5">
              <h3 className="font-serif text-xl font-semibold text-forest">{faq.q}</h3>
              <p className="text-sm text-charcoal/75">{faq.a}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* 12. PRICING HIGHLIGHTS */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 text-center">
          <h2 className="font-serif text-4xl font-semibold text-forest">Transparent Studio Pricing</h2>
          <p className="mt-1 text-sm text-charcoal/70">Start designing free; unlock publishing, unlimited exports, and expanded guest quotas when ready.</p>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {plans.map((p: any) => (
            <Card key={p.id} className={p.code === "royal_invite" ? "border-2 border-forest relative" : ""}>
              {p.code === "royal_invite" && (
                <Badge variant="forest" className="absolute -top-3 right-6">Most Popular</Badge>
              )}
              <h3 className="font-serif text-2xl font-semibold text-forest">{p.name}</h3>
              <p className="mt-1 text-xs text-charcoal/70">{p.description}</p>
              <div className="my-5 font-serif text-4xl font-bold text-forest">
                {formatMoneyMinor(p.amount_minor, p.currency, currency)}
              </div>
              <ul className="space-y-2 text-sm text-charcoal/80 mb-6">
                {(p.features || []).map((f: string) => (
                  <li key={f} className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-forest shrink-0" /> {f}
                  </li>
                ))}
              </ul>
              <Link to="/templates" className="block">
                <Button variant={p.code === "royal_invite" ? "primary" : "outline"} className="w-full">
                  Choose Plan
                </Button>
              </Link>
            </Card>
          ))}
        </div>
      </section>

      {/* 13. FINAL CTA */}
      <section className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 text-center">
        <Card className="border-gold/50 bg-ivory-paper py-12 px-6 space-y-5">
          <Globe className="mx-auto h-8 w-8 text-gold-deep" />
          <h2 className="font-serif text-4xl font-semibold text-forest">Ready to Begin Your Wedding Story?</h2>
          <p className="mx-auto max-w-xl text-sm text-charcoal/75">
            Design your custom invitation in minutes, preview across mobile and desktop, or commission a bespoke wedding film today.
          </p>
          <div className="flex justify-center gap-4">
            <Link to="/templates"><Button size="lg">Create Your Invitation</Button></Link>
            <Link to="/videos"><Button variant="outline" size="lg">Explore Wedding Videos</Button></Link>
          </div>
        </Card>
      </section>
    </div>
  );
};
