import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Check, Sparkles, Video, Layers, Send } from "lucide-react";
import { apiRequest } from "@/services/apiClient";
import { useUiStore } from "@/stores/uiStore";
import { formatMoneyMinor } from "@/utils/i18n";
import { Badge, Button, Card, Input, Textarea } from "@/components/ui/DesignSystem";

export const WeddingInvitationsLandingPage: React.FC = () => (
  <div className="mx-auto max-w-6xl px-4 py-16 space-y-12">
    <div className="text-center space-y-4">
      <Badge variant="gold">Digital Wedding Invitations</Badge>
      <h1 className="font-serif text-5xl font-semibold text-forest">Crafted for Multi-Event Weddings</h1>
      <p className="mx-auto max-w-2xl text-charcoal/75">
        From intimate Kerala Temple weddings to 6-event Udaipur destination celebrations and European chateau ceremonies, personalize every detail with zero design complexity.
      </p>
      <div className="flex justify-center gap-3 pt-2">
        <Link to="/templates"><Button size="lg">Browse 105+ Templates</Button></Link>
        <Link to="/how-it-works"><Button variant="outline" size="lg">See How It Works</Button></Link>
      </div>
    </div>
    <div className="grid gap-6 md:grid-cols-3">
      {[
        { title: "Template-Safe Switching", desc: "Change templates anytime without losing your couple story, event schedules, photos, or RSVPs." },
        { title: "Personalized Guest Links", desc: "Greet every guest by name automatically, track when they open, and collect per-event RSVPs." },
        { title: "Maps, Music & Digital Shagun", desc: "One-tap Google Maps directions per ceremony, curated classical audio, and optional UPI gift QR." },
      ].map((f) => (
        <Card key={f.title} className="space-y-2">
          <Sparkles className="h-6 w-6 text-gold-deep" />
          <h3 className="font-serif text-2xl font-semibold text-forest">{f.title}</h3>
          <p className="text-sm text-charcoal/75">{f.desc}</p>
        </Card>
      ))}
    </div>
  </div>
);

export const HowItWorksPage: React.FC = () => (
  <div className="mx-auto max-w-5xl px-4 py-16 space-y-12">
    <div className="text-center space-y-3">
      <h1 className="font-serif text-5xl font-semibold text-forest">How Pranaya Studio Works</h1>
      <p className="text-charcoal/75">Two signature creative workflows—self-serve Digital Invitations & Artist-Crafted Wedding Videos.</p>
    </div>
    <div className="grid gap-6 md:grid-cols-2">
      <Card className="space-y-4">
        <Layers className="h-7 w-7 text-forest" />
        <h2 className="font-serif text-3xl font-semibold text-forest">Digital Invitation Builder</h2>
        <ol className="space-y-2 text-sm text-charcoal/80 list-decimal list-inside">
          <li>Select your culture, religion & template from 105+ designs</li>
          <li>Follow the 12-step guided builder with live two-column preview</li>
          <li>Add unlimited events (Haldi, Muhurtham, Nikah, Church, Reception)</li>
          <li>Upload gallery photos, choose background music & gift QR</li>
          <li>Publish your custom URL, print QR code & track RSVPs</li>
        </ol>
        <Link to="/templates"><Button size="sm">Start Building</Button></Link>
      </Card>
      <Card className="space-y-4">
        <Video className="h-7 w-7 text-gold-deep" />
        <h2 className="font-serif text-3xl font-semibold text-forest">Bespoke Wedding Video Studio</h2>
        <ol className="space-y-2 text-sm text-charcoal/80 list-decimal list-inside">
          <li>Browse 15 categories & watch sample films</li>
          <li>Select your package & enter couple, venue & language details</li>
          <li>Upload high-resolution photos securely to private studio storage</li>
          <li>Track 14 real-time studio stages, review watermarked preview & approve</li>
          <li>Receive final 4K/HD download via dashboard, email & WhatsApp</li>
        </ol>
        <Link to="/videos"><Button variant="secondary" size="sm">Browse Video Catalog</Button></Link>
      </Card>
    </div>
  </div>
);

export const PricingPage: React.FC = () => {
  const { currency } = useUiStore();
  const { data } = useQuery({
    queryKey: ["pricing-plans-page"],
    queryFn: () => apiRequest<any[]>("/payments/plans", { skipAuth: true }),
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-16 space-y-10">
      <div className="text-center space-y-3">
        <Badge variant="gold">Configurable Plans · Coupon Friendly</Badge>
        <h1 className="font-serif text-5xl font-semibold text-forest">Plans & Wedding Packages</h1>
        <p className="text-charcoal/75">Use launch code <strong className="text-forest">PRANAYA10</strong> at Razorpay checkout for 10% off.</p>
      </div>
      <div className="grid gap-6 md:grid-cols-3">
        {(data?.data || []).map((p) => (
          <Card key={p.id} className="flex flex-col justify-between">
            <div>
              <h3 className="font-serif text-2xl font-semibold text-forest">{p.name}</h3>
              <p className="mt-1 text-xs text-charcoal/70">{p.description}</p>
              <div className="my-5 font-serif text-4xl font-bold text-forest">
                {formatMoneyMinor(p.amount_minor, p.currency, currency)}
              </div>
              <ul className="space-y-2 text-sm text-charcoal/80 mb-6">
                {(p.features_json || []).map((f: string) => (
                  <li key={f} className="flex items-center gap-2"><Check className="h-4 w-4 text-forest" /> {f}</li>
                ))}
              </ul>
            </div>
            <Link to="/templates"><Button className="w-full">Select Template & Get Started</Button></Link>
          </Card>
        ))}
      </div>
    </div>
  );
};

export const AboutPage: React.FC = () => (
  <div className="mx-auto max-w-4xl px-4 py-16 space-y-6">
    <Badge variant="sage">Born in Kerala · Built for the World</Badge>
    <h1 className="font-serif text-5xl font-semibold text-forest">Where Heritage Artistry Meets Modern Engineering</h1>
    <p className="text-base leading-relaxed text-charcoal/80">
      Pranaya Studio was founded with a singular belief: digital wedding invitations should carry the warmth, cultural dignity, and craft of handcrafted heirloom stationery—without ever sacrificing modern mobile convenience.
    </p>
    <p className="text-base leading-relaxed text-charcoal/80">
      From Kasavu weavers and Kerala mural motifs to Chettinad palaces, Muslim geometric arabesques, Syrian Christian chapels, and Scandinavian minimalism, our design team respects every tradition without blending sacred symbols inappropriately.
    </p>
  </div>
);

export const ContactPage: React.FC = () => {
  const { pushToast } = useUiStore();
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSent(true);
    pushToast("Inquiry received by Pranaya Concierge.", "success");
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-16 space-y-8">
      <div className="text-center space-y-2">
        <h1 className="font-serif text-5xl font-semibold text-forest">Concierge & Support</h1>
        <p className="text-sm text-charcoal/75">Need help customizing an invitation or planning a bespoke wedding video? Write to our studio team.</p>
      </div>
      <Card>
        {sent ? (
          <div className="py-8 text-center space-y-3">
            <h3 className="font-serif text-3xl font-semibold text-forest">Thank You for Reaching Out</h3>
            <p className="text-sm text-charcoal/75">Our Kochi & Bengaluru studio team responds within 4 business hours. Existing customers can also track support tickets inside the Dashboard.</p>
            <Link to="/dashboard/support"><Button size="sm">Open Customer Support Tickets</Button></Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Your Name" required placeholder="Meera Nair" />
              <Input label="Email Address" type="email" required placeholder="meera@example.com" />
            </div>
            <Input label="Wedding Date & Location" placeholder="Dec 20, 2026 · Kochi, Kerala" />
            <Textarea label="How can we help?" rows={4} required placeholder="Tell us about your ceremony or custom video vision..." />
            <Button type="submit"><Send className="h-4 w-4" /> Send Message</Button>
          </form>
        )}
      </Card>
    </div>
  );
};
