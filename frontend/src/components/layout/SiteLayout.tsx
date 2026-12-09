import React, { useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { Menu, X, Sparkles, LayoutDashboard, Shield, LogOut } from "lucide-react";
import { useAuthStore } from "@/stores/authStore";
import { useLocalDraftStore } from "@/stores/localDraftStore";
import { useUiStore } from "@/stores/uiStore";
import { LANGUAGE_OPTIONS, SupportedLang } from "@/utils/i18n";
import { ContextualAuthModal } from "@/components/auth/ContextualAuthModal";
import { Button, ToastViewport } from "@/components/ui/DesignSystem";
import { ModernSelect } from "@/components/ui/ModernSelect";

const NAV_LINKS = [
  { to: "/", label: "Home" },
  { to: "/wedding-invitations", label: "Wedding Invitations" },
  { to: "/templates", label: "Browse Templates" },
  { to: "/videos", label: "Wedding Videos" },
  { to: "/how-it-works", label: "How It Works" },
  { to: "/pricing", label: "Pricing" },
  { to: "/about", label: "About Us" },
  { to: "/contact", label: "Contact" },
];

export const SiteLayout: React.FC = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const { user, clearSession } = useAuthStore();
  const { drafts } = useLocalDraftStore();
  const { siteLang, setSiteLang, currency, setCurrency } = useUiStore();
  const navigate = useNavigate();

  const localDraftCount = Object.keys(drafts || {}).length;
  const isAdmin = user?.roles?.some((r) => r !== "customer");

  const handleLogout = () => {
    clearSession();
    navigate("/");
  };

  return (
    <div className="min-h-screen flex flex-col bg-ivory text-charcoal">
      <header className="sticky top-0 z-40 border-b border-gold/25 bg-ivory/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-full border border-gold/60 bg-forest text-gold">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <span className="font-serif text-2xl font-bold tracking-tight text-forest">Pranaya</span>
              <span className="block text-[10px] uppercase tracking-[0.26em] text-gold-deep">Studio Atelier</span>
            </div>
          </Link>

          <nav className="hidden xl:flex items-center gap-5">
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `text-xs font-medium tracking-wide transition-colors ${
                    isActive ? "text-forest underline decoration-gold underline-offset-8" : "text-charcoal/75 hover:text-forest"
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden lg:flex items-center gap-2.5">
            <div className="w-36">
              <ModernSelect
                allowClear={false}
                value={siteLang}
                onChange={(v) => setSiteLang((v || "en") as SupportedLang)}
                placeholder="Language"
                options={LANGUAGE_OPTIONS.map((l) => ({
                  value: l.code,
                  label: l.label,
                }))}
              />
            </div>
            <button
              type="button"
              onClick={() => setCurrency(currency === "INR" ? "USD" : "INR")}
              className="rounded-full border border-gold/30 bg-white px-2.5 py-1 text-xs font-medium text-forest hover:bg-ivory-warm"
            >
              {currency === "INR" ? "₹ INR" : "$ USD"}
            </button>

            {user ? (
              <>
                {isAdmin && (
                  <Link to="/admin">
                    <Button variant="outline" size="sm">
                      <Shield className="h-3.5 w-3.5" /> Admin
                    </Button>
                  </Link>
                )}
                <Link to="/dashboard">
                  <Button variant="primary" size="sm">
                    <LayoutDashboard className="h-3.5 w-3.5" /> Dashboard
                  </Button>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  title="Logout"
                  className="rounded-full p-2 text-charcoal/60 hover:bg-forest/10 hover:text-forest"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </>
            ) : (
              <>
                {localDraftCount > 0 && (
                  <Link to="/dashboard">
                    <Button variant="outline" size="sm">
                      My Invitations ({localDraftCount})
                    </Button>
                  </Link>
                )}
                <Button variant="ghost" size="sm" onClick={() => setAuthModalOpen(true)}>Login</Button>
                <Link to="/templates">
                  <Button variant="primary" size="sm">Get Started</Button>
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            className="xl:hidden rounded-full border border-gold/30 p-2 text-forest"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="xl:hidden border-t border-gold/20 bg-ivory-paper px-5 py-4 space-y-3">
            <div className="grid grid-cols-2 gap-2">
              {NAV_LINKS.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-charcoal hover:bg-forest/5 hover:text-forest"
                >
                  {item.label}
                </Link>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-gold/20">
              <div className="w-36">
                <ModernSelect
                  allowClear={false}
                  value={siteLang}
                  onChange={(v) => setSiteLang((v || "en") as SupportedLang)}
                  options={LANGUAGE_OPTIONS.map((l) => ({ value: l.code, label: l.label }))}
                />
              </div>
              <button
                type="button"
                onClick={() => setCurrency(currency === "INR" ? "USD" : "INR")}
                className="rounded-xl border border-gold/30 bg-white px-3 py-2 text-xs font-medium text-forest"
              >
                {currency === "INR" ? "₹ INR" : "$ USD"}
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-gold/20">
              {user ? (
                <>
                  <Link to="/dashboard" onClick={() => setMobileOpen(false)}>
                    <Button size="sm">Dashboard</Button>
                  </Link>
                  {isAdmin && (
                    <Link to="/admin" onClick={() => setMobileOpen(false)}>
                      <Button variant="outline" size="sm">Admin Studio</Button>
                    </Link>
                  )}
                  <Button variant="ghost" size="sm" onClick={handleLogout}>Logout</Button>
                </>
              ) : (
                <>
                  {localDraftCount > 0 && (
                    <Link to="/dashboard" onClick={() => setMobileOpen(false)}>
                      <Button variant="outline" size="sm">My Invitations ({localDraftCount})</Button>
                    </Link>
                  )}
                  <Button variant="outline" size="sm" onClick={() => { setMobileOpen(false); setAuthModalOpen(true); }}>Login</Button>
                  <Link to="/templates" onClick={() => setMobileOpen(false)}>
                    <Button size="sm">Get Started</Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-gold/25 bg-forest text-ivory">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid gap-10 md:grid-cols-4">
            <div className="space-y-3">
              <div className="font-serif text-3xl font-bold text-gold">Pranaya Studio</div>
              <p className="text-sm text-ivory/80 leading-relaxed">
                Luxury digital wedding invitations and bespoke handcrafted wedding films—born in Kerala, celebrating weddings across India & the world.
              </p>
            </div>
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-widest text-gold mb-3">Invitations</h4>
              <ul className="space-y-2 text-sm text-ivory/80">
                <li><Link to="/templates?state=Kerala" className="hover:text-gold">Kerala Kasavu & Mural</Link></li>
                <li><Link to="/templates?region=South+India" className="hover:text-gold">South Indian Collections</Link></li>
                <li><Link to="/templates?region=North+India" className="hover:text-gold">Royal North Indian</Link></li>
                <li><Link to="/templates?country=France" className="hover:text-gold">Western & Destination</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-widest text-gold mb-3">Platform</h4>
              <ul className="space-y-2 text-sm text-ivory/80">
                <li><Link to="/videos" className="hover:text-gold">Wedding Video Marketplace</Link></li>
                <li><Link to="/how-it-works" className="hover:text-gold">How It Works</Link></li>
                <li><Link to="/pricing" className="hover:text-gold">Pricing Plans</Link></li>
                <li><Link to="/dashboard" className="hover:text-gold">Customer Studio</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-widest text-gold mb-3">Studio Concierge</h4>
              <ul className="space-y-2 text-sm text-ivory/80">
                <li>Kochi · Bengaluru · London</li>
                <li>concierge@pranaya.studio</li>
                <li><Link to="/contact" className="hover:text-gold">Support & Inquiries</Link></li>
                <li><Link to="/about" className="hover:text-gold">Our Craft & Ethics</Link></li>
              </ul>
            </div>
          </div>
          <div className="mt-12 border-t border-ivory/15 pt-6 flex flex-col sm:flex-row justify-between items-center text-xs text-ivory/65 gap-3">
            <span>© {new Date().getFullYear()} Pranaya Studio Technologies. All rights reserved.</span>
            <span>Razorpay Verified Payments · Supabase Encrypted Storage · Multi-Language Ready</span>
          </div>
        </div>
      </footer>
      <ToastViewport />
      <ContextualAuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        contextMode="login"
      />
    </div>
  );
};
