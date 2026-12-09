import React, { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Search, Heart, Scale, X, SlidersHorizontal, Sparkles } from "lucide-react";
import { apiRequest } from "@/services/apiClient";
import { TemplateItem } from "@/types/api";
import { useAuthStore } from "@/stores/authStore";
import { createDefaultInvitationDraft, useLocalDraftStore } from "@/stores/localDraftStore";
import { useUiStore } from "@/stores/uiStore";
import { formatMoneyMinor } from "@/utils/i18n";
import { Badge, Button, Card, Drawer, EmptyState, Skeleton } from "@/components/ui/DesignSystem";
import { ColorSwatchCircle, ModernSelect, ModernSelectOption } from "@/components/ui/ModernSelect";
import { TemplatePreviewButton, TemplateQuickView, TemplateQuickViewTrigger } from "@/features/templates/demo/TemplateDemo";

function inferColorHex(name: string): { primary: string; accent: string } {
  const n = name.toLowerCase();
  if (n.includes("dark red") || n.includes("burgundy") || n.includes("maroon")) return { primary: "#6B1923", accent: "#C6A66B" };
  if (n.includes("red") || n.includes("crimson") || n.includes("vermilion")) return { primary: "#8A1C24", accent: "#D2A748" };
  if (n.includes("green") || n.includes("emerald") || n.includes("kasavu") || n.includes("olive")) return { primary: "#173F35", accent: "#C6A66B" };
  if (n.includes("blue") || n.includes("navy") || n.includes("turquoise") || n.includes("indigo")) return { primary: "#1A355B", accent: "#9FB9D6" };
  if (n.includes("pink") || n.includes("rose") || n.includes("blush")) return { primary: "#8F3C52", accent: "#D8B9B4" };
  if (n.includes("gold") || n.includes("saffron") || n.includes("yellow") || n.includes("marigold") || n.includes("champagne")) return { primary: "#D2A748", accent: "#5E3E16" };
  if (n.includes("purple") || n.includes("plum") || n.includes("lavender")) return { primary: "#533E68", accent: "#C8A986" };
  if (n.includes("brown") || n.includes("sandalwood") || n.includes("terracotta") || n.includes("teak")) return { primary: "#5B4334", accent: "#C8A677" };
  if (n.includes("black") || n.includes("obsidian") || n.includes("charcoal")) return { primary: "#1F1F22", accent: "#C6A66B" };
  if (n.includes("white") || n.includes("ivory") || n.includes("pearl")) return { primary: "#FAF6EE", accent: "#B7A370" };
  return { primary: "#173F35", accent: "#C6A66B" };
}

export const TemplatesPage: React.FC = () => {
  const [quickTpl, setQuickTpl] = useState<TemplateItem | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { user, accessToken } = useAuthStore();
  const { upsertDraft } = useLocalDraftStore();
  const { currency, compareList, toggleCompare, clearCompare, recentlyViewed, addRecentlyViewed, pushToast } = useUiStore();

  const [searchInput, setSearchInput] = useState(searchParams.get("q") || "");
  const [debouncedQ, setDebouncedQ] = useState(searchParams.get("q") || "");
  const [compareOpen, setCompareOpen] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [filters, setFilters] = useState({
    country: searchParams.get("country") || "",
    state: searchParams.get("state") || "",
    region: searchParams.get("region") || "",
    religion: searchParams.get("religion") || "",
    style: searchParams.get("style") || "",
    color: searchParams.get("color") || "",
    theme: searchParams.get("theme") || "",
    tradition_type: searchParams.get("tradition_type") || "",
    luxury_tier: searchParams.get("luxury_tier") || "",
    wedding_type: searchParams.get("wedding_type") || "",
    orientation: searchParams.get("orientation") || "",
    is_premium: searchParams.get("is_premium") || "",
    newly_added: searchParams.get("newly_added") || "",
    most_popular: searchParams.get("most_popular") || "",
    category: searchParams.get("category") || "",
    sort: searchParams.get("sort") || "recommended",
    page: Number(searchParams.get("page") || 1),
  });

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(searchInput), 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const queryStr = new URLSearchParams(
    Object.entries({ ...filters, q: debouncedQ, page_size: 24 })
      .filter(([, v]) => v !== "" && v !== null && v !== undefined)
      .map(([k, v]) => [k, String(v)])
  ).toString();

  const facetQueryStr = new URLSearchParams(
    Object.entries({ ...filters, q: debouncedQ })
      .filter(([k, v]) => v !== "" && v !== null && v !== undefined && !["sort", "page", "newly_added", "most_popular"].includes(k))
      .map(([k, v]) => [k, String(v)])
  ).toString();

  const { data: facets } = useQuery({
    queryKey: ["template-facets", facetQueryStr],
    queryFn: () =>
      apiRequest<any>(facetQueryStr ? `/templates/filters?${facetQueryStr}` : "/templates/filters", {
        skipAuth: true,
      }),
  });

  const { data: templatesRes, isLoading } = useQuery({
    queryKey: ["templates-catalog", queryStr],
    queryFn: () => apiRequest<TemplateItem[]>(`/templates?${queryStr}`),
  });

  const { data: suggestions } = useQuery({
    queryKey: ["template-suggestions", debouncedQ],
    enabled: debouncedQ.trim().length >= 2,
    queryFn: () => apiRequest<any[]>(`/templates/suggestions?q=${encodeURIComponent(debouncedQ)}`, { skipAuth: true }),
  });

  const wishlistMutation = useMutation({
    mutationFn: (tpl: TemplateItem) =>
      apiRequest(`/wishlist/${tpl.id}`, { method: tpl.wishlisted ? "DELETE" : "POST" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["templates-catalog"] });
      pushToast("Wishlist updated", "success");
    },
    onError: () => pushToast("Sign in to save templates to your wishlist", "info"),
  });

  const useTemplateMutation = useMutation({
    mutationFn: (tpl: TemplateItem) =>
      apiRequest<any>("/invitations", {
        method: "POST",
        body: JSON.stringify({
          template_id: tpl.id,
          title: `${tpl.name} Wedding`,
          wedding_category: tpl.tradition_type === "modern" ? "western" : "indian_traditional",
          religion_style: tpl.religion?.toLowerCase() || "hindu",
          invitation_language: tpl.default_language || "en",
        }),
      }),
    onSuccess: (res) => {
      pushToast("Draft created! Opening live invitation builder.", "success");
      navigate(`/edit/${res.data.id}?template=${res.data.template?.slug || ""}`);
    },
    onError: (err: any) => {
      pushToast(err.message || "Could not start invitation", "error");
    },
  });

  const handleStartTemplate = (tpl: TemplateItem) => {
    addRecentlyViewed(tpl);
    if (!accessToken) {
      const localDraft = createDefaultInvitationDraft(tpl);
      upsertDraft(localDraft);
      pushToast("Draft started on this device! Sign in anytime to save permanently.", "info");
      navigate(`/edit/${localDraft.id}?template=${tpl.slug}`);
      return;
    }
    useTemplateMutation.mutate(tpl);
  };

  const updateFilter = (key: string, val: string) => {
    setFilters((prev) => {
      const next = { ...prev, [key]: val, page: 1 };
      // Clear dependent child filters when parent location changes
      if (key === "country") {
        next.state = "";
        next.region = "";
      } else if (key === "region") {
        next.state = "";
      }
      return next;
    });
  };

  const clearAll = () => {
    setSearchInput("");
    setDebouncedQ("");
    setSearchParams({});
    setFilters({
      country: "", state: "", region: "", religion: "", style: "",
      color: "", theme: "", tradition_type: "", luxury_tier: "", wedding_type: "",
      orientation: "", is_premium: "", newly_added: "", most_popular: "", category: "",
      sort: "recommended", page: 1,
    });
  };

  const activeChips = Object.entries({ ...filters, q: debouncedQ }).filter(
    ([k, v]) => v && k !== "sort" && k !== "page"
  );

  const items = templatesRes?.data || [];
  const meta = templatesRes?.meta;
  const f = facets?.data || {};

  // Automatically reconcile stale dependent selections if parent constraints removed them
  useEffect(() => {
    if (!facets?.data) return;
    setFilters((prev) => {
      let changed = false;
      const next = { ...prev };
      if (prev.state && f.states && !f.states.includes(prev.state)) {
        next.state = "";
        changed = true;
      }
      if (prev.region && f.regions && !f.regions.includes(prev.region)) {
        next.region = "";
        changed = true;
      }
      return changed ? next : prev;
    });
  }, [facets]);

  const toOptions = (arr: string[] = []): ModernSelectOption[] =>
    arr.map((v) => ({ value: v, label: v }));

  const colorOptions: ModernSelectOption[] =
    Array.isArray(f.colors_with_hex) && f.colors_with_hex.length > 0
      ? f.colors_with_hex.map((c: { name: string; primary_hex: string; accent_hex: string }) => ({
          value: c.name,
          label: c.name,
          colorHex: c.primary_hex,
          accentHex: c.accent_hex,
        }))
      : (f.colors || []).map((c: string) => {
          const hex = inferColorHex(c);
          return {
            value: c,
            label: c,
            colorHex: hex.primary,
            accentHex: hex.accent,
          };
        });

  const renderFilterControls = () => (
    <div className="space-y-3">
      <div className="flex items-center justify-between border-b border-gold/20 pb-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-forest">
          <SlidersHorizontal className="h-3.5 w-3.5" /> Smart Filters
        </span>
        {activeChips.length > 0 && (
          <button type="button" onClick={clearAll} className="text-xs font-medium text-red-700 hover:underline">
            Clear All
          </button>
        )}
      </div>

      <ModernSelect
        label="Country"
        placeholder="All Countries"
        value={filters.country}
        onChange={(v) => updateFilter("country", v)}
        options={toOptions(f.countries)}
      />

      {(!filters.country || (f.states || []).length > 0) && (
        <ModernSelect
          label="State / Province"
          placeholder="All States"
          value={filters.state}
          onChange={(v) => updateFilter("state", v)}
          options={toOptions(f.states)}
        />
      )}

      <ModernSelect
        label="Region"
        placeholder="All Regions"
        value={filters.region}
        onChange={(v) => updateFilter("region", v)}
        options={toOptions(f.regions)}
      />

      <ModernSelect
        label="Religion"
        placeholder="All Religions"
        value={filters.religion}
        onChange={(v) => updateFilter("religion", v)}
        options={toOptions(f.religions)}
      />

      <ModernSelect
        label="Colour Palette"
        placeholder="All Colours"
        value={filters.color}
        onChange={(v) => updateFilter("color", v)}
        options={colorOptions}
      />

      <ModernSelect
        label="Wedding Style"
        placeholder="All Styles"
        value={filters.style}
        onChange={(v) => updateFilter("style", v)}
        options={toOptions(f.styles)}
      />

      <ModernSelect
        label="Design Theme / Motif"
        placeholder="All Motifs"
        value={filters.theme}
        onChange={(v) => updateFilter("theme", v)}
        options={toOptions(f.themes)}
      />

      <ModernSelect
        label="Tradition / Modern"
        placeholder="All Traditions"
        value={filters.tradition_type}
        onChange={(v) => updateFilter("tradition_type", v)}
        options={[
          { value: "traditional", label: "Traditional" },
          { value: "modern", label: "Modern" },
          { value: "fusion", label: "Fusion" },
        ].filter((o) => !f.tradition_types || f.tradition_types.includes(o.value))}
      />

      <ModernSelect
        label="Luxury / Budget Tier"
        placeholder="All Tiers"
        value={filters.luxury_tier}
        onChange={(v) => updateFilter("luxury_tier", v)}
        options={[
          { value: "royal", label: "Royal" },
          { value: "luxury", label: "Luxury" },
          { value: "standard", label: "Standard" },
          { value: "budget", label: "Budget" },
        ].filter((o) => !f.luxury_tiers || f.luxury_tiers.includes(o.value))}
      />

      <ModernSelect
        label="Wedding Type"
        placeholder="All Wedding Types"
        value={filters.wedding_type}
        onChange={(v) => updateFilter("wedding_type", v)}
        options={toOptions(f.wedding_types)}
      />

      <ModernSelect
        label="Orientation"
        placeholder="All Orientations"
        value={filters.orientation}
        onChange={(v) => updateFilter("orientation", v)}
        options={[
          { value: "portrait", label: "Portrait" },
          { value: "square", label: "Square" },
          { value: "responsive", label: "Responsive" },
        ]}
      />

      <ModernSelect
        label="Free / Premium"
        placeholder="All Pricing"
        value={filters.is_premium}
        onChange={(v) => updateFilter("is_premium", v)}
        options={[
          { value: "false", label: "Free" },
          { value: "true", label: "Premium" },
        ]}
      />

      <div className="space-y-2 pt-2 text-xs">
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" className="accent-forest" checked={filters.newly_added === "true"} onChange={(e) => updateFilter("newly_added", e.target.checked ? "true" : "")} />
          Newly Added
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" className="accent-forest" checked={filters.most_popular === "true"} onChange={(e) => updateFilter("most_popular", e.target.checked ? "true" : "")} />
          Most Popular (Score 88+)
        </label>
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8 space-y-6 sm:space-y-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <Badge variant="gold">200+ Cultural & Global Painted Templates</Badge>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-forest sm:text-5xl">Wedding Template Marketplace</h1>
          <p className="mt-1 text-sm text-charcoal/75">Search across Kerala Kasavu, South Indian temples, Royal North Indian palaces, Magnolia Vow, Ivory Seal, Gilded Salon, Noor Palace & Western estates—start editing immediately with no login required.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          {compareList.length > 0 && (
            <Button variant="secondary" size="sm" onClick={() => setCompareOpen(true)}>
              <Scale className="h-4 w-4" /> Compare ({compareList.length})
            </Button>
          )}
          <div className="w-full sm:w-56">
            <ModernSelect
              allowClear={false}
              value={filters.sort}
              onChange={(v) => updateFilter("sort", v || "recommended")}
              placeholder="Sort: Recommended"
              options={[
                { value: "recommended", label: "Sort: Recommended" },
                { value: "popular", label: "Most Popular" },
                { value: "newest", label: "Newest Added" },
                { value: "featured", label: "Featured Designs" },
                { value: "alphabetical", label: "Alphabetical (A-Z)" },
                { value: "price_asc", label: "Price: Low to High" },
                { value: "price_desc", label: "Price: High to Low" },
              ]}
            />
          </div>
        </div>
      </div>

      {/* Search Bar & Suggestions */}
      <div className="relative">
        <Search className="absolute left-4 top-3.5 h-4 w-4 text-charcoal/45" />
        <input
          type="search"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="Search by template name, Kerala, Muslim, Christian, gold, floral, palace..."
          className="w-full rounded-2xl border border-gold/40 bg-white py-3 pl-11 pr-4 text-sm shadow-card focus:border-forest focus:outline-none"
        />
        {debouncedQ.length >= 2 && (suggestions?.data?.length || 0) > 0 && (
          <div className="mt-1 flex flex-wrap gap-2">
            {suggestions!.data.slice(0, 5).map((s) => (
              <TemplateQuickViewTrigger
                key={s.slug}
                slug={s.slug}
                name={s.name}
                className="rounded-full border border-gold/30 bg-ivory-paper px-3 py-1 text-xs text-forest hover:bg-forest hover:text-ivory"
              >
                {s.name} {s.state ? `· ${s.state}` : ""}
              </TemplateQuickViewTrigger>
            ))}
          </div>
        )}
      </div>

      {/* 12 Curated Collection Quick Pills (Horizontally scrollable on mobile) */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1.5 sm:flex-wrap sm:overflow-visible">
        {[
          { label: "All Designs", qVal: "" },
          { label: "Red & Crimson", qVal: "Red" },
          { label: "Green & Magnolia", qVal: "Green" },
          { label: "Blue & Porcelain", qVal: "Blue" },
          { label: "Gold & Mandala", qVal: "Gold" },
          { label: "Dragon Phoenix", qVal: "Dragon" },
          { label: "Traditional Silk", qVal: "Traditional" },
          { label: "Minimalist Hero", qVal: "Minimalist" },
          { label: "Floral & Rose", qVal: "Floral" },
          { label: "Garden & Botanical", qVal: "Garden" },
          { label: "Royal European", qVal: "Baroque" },
          { label: "Arabic & Noor Palace", qVal: "Noor Palace" },
          { label: "Boho & Watercolor", qVal: "Boho" },
        ].map((pill) => {
          const isActive = pill.qVal === "" ? !searchInput : searchInput.toLowerCase() === pill.qVal.toLowerCase();
          return (
            <button
              key={pill.label}
              type="button"
              onClick={() => {
                setSearchInput(pill.qVal);
                setDebouncedQ(pill.qVal);
                updateFilter("page", "1");
              }}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                isActive
                  ? "bg-forest text-ivory shadow-sm"
                  : "border border-gold/30 bg-white text-forest hover:border-forest"
              }`}
            >
              {pill.label}
            </button>
          );
        })}
      </div>

      {/* Mobile Sticky Filter Toggle Bar */}
      <div className="flex items-center justify-between gap-2 lg:hidden">
        <Button variant="outline" size="sm" onClick={() => setMobileFiltersOpen(true)}>
          <SlidersHorizontal className="h-4 w-4" />
          Filters {activeChips.length > 0 ? `(${activeChips.length})` : ""}
        </Button>
        <span className="text-xs text-charcoal/70">
          {meta?.total || items.length} designs
        </span>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block lg:col-span-3 space-y-4">
          <Card className="p-4">
            {renderFilterControls()}
          </Card>
        </aside>

        {/* Results Area */}
        <div className="lg:col-span-9 space-y-5">
          {activeChips.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {activeChips.map(([k, v]) => (
                <span key={k} className="inline-flex items-center gap-1.5 rounded-full bg-forest px-3 py-1 text-xs text-ivory">
                  {k}: {String(v)}
                  <button type="button" onClick={() => (k === "q" ? setSearchInput("") : updateFilter(k, ""))}>
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          )}

          <div className="text-xs text-charcoal/70">
            Showing <strong>{items.length}</strong> of <strong>{meta?.total || items.length}</strong> curated templates
          </div>

          {isLoading ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-96" />)}
            </div>
          ) : items.length === 0 ? (
            <EmptyState
              icon={<Sparkles className="h-6 w-6" />}
              title="No matching templates"
              description="Try clearing a filter chip or broadening your state or religion selection."
              action={<Button onClick={clearAll}>Reset Filters</Button>}
            />
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((tpl) => (
                <Card key={tpl.id} className="group flex flex-col justify-between overflow-hidden p-0">
                  <div>
                    <div className="relative bg-ivory-warm">
                      <button
                        type="button"
                        className="block w-full"
                        aria-label={`Quick view ${tpl.name}`}
                        onClick={() => {
                          addRecentlyViewed(tpl);
                          setQuickTpl(tpl);
                        }}
                      >
                        <img src={tpl.thumbnail_url} alt={tpl.name} className="h-72 w-full object-cover transition-transform duration-500 group-hover:scale-105" loading="lazy" />
                      </button>
                      <div className="absolute top-3 left-3 flex gap-1.5">
                        <Badge variant={tpl.is_premium ? "gold" : "forest"}>
                          {tpl.is_premium ? formatMoneyMinor(tpl.price_minor, tpl.currency, currency) : "Free"}
                        </Badge>
                      </div>
                      <button
                        type="button"
                        aria-label="Toggle wishlist"
                        onClick={() => wishlistMutation.mutate(tpl)}
                        className={`absolute top-3 right-3 rounded-full p-2 shadow-sm transition-colors ${
                          tpl.wishlisted ? "bg-red-600 text-white" : "bg-white/90 text-charcoal hover:text-red-600"
                        }`}
                      >
                        <Heart className={`h-4 w-4 ${tpl.wishlisted ? "fill-current" : ""}`} />
                      </button>
                    </div>
                    <div className="p-4 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <button type="button" className="min-w-0 text-left" onClick={() => { addRecentlyViewed(tpl); setQuickTpl(tpl); }}>
                          <h3 className="font-serif text-xl font-semibold text-forest truncate">{tpl.name}</h3>
                        </button>
                        {tpl.palettes?.[0] && (
                          <ColorSwatchCircle
                            primary={tpl.palettes[0].primary_hex}
                            accent={tpl.palettes[0].accent_hex}
                            size="sm"
                          />
                        )}
                      </div>
                      <p className="text-xs text-charcoal/70">{tpl.category_name}</p>
                      <div className="flex flex-wrap gap-1">
                        {tpl.state && <Badge>{tpl.state}</Badge>}
                        {tpl.religion && <Badge variant="sage">{tpl.religion}</Badge>}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 border-t border-gold/20 p-3">
                    <Button variant="ghost" size="sm" className="shrink-0 px-2" onClick={() => toggleCompare(tpl)} aria-label={`Compare ${tpl.name}`} title="Compare">
                      <Scale className="h-3.5 w-3.5" />
                    </Button>
                    <TemplatePreviewButton slug={tpl.slug} name={tpl.name} variant="outline" className="flex-1" onUse={() => handleStartTemplate(tpl)} />
                    <Button size="sm" className="flex-1 whitespace-nowrap" onClick={() => handleStartTemplate(tpl)}>
                      Use Template
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}

          {/* Pagination */}
          {meta && meta.total_pages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-4">
              <Button
                variant="outline"
                size="sm"
                disabled={filters.page <= 1}
                onClick={() => setFilters((p) => ({ ...p, page: p.page - 1 }))}
              >
                Previous
              </Button>
              <span className="text-xs text-charcoal/75">
                Page {meta.page} of {meta.total_pages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={filters.page >= meta.total_pages}
                onClick={() => setFilters((p) => ({ ...p, page: p.page + 1 }))}
              >
                Next
              </Button>
            </div>
          )}

          {/* Recently Viewed */}
          {recentlyViewed.length > 0 && (
            <div className="pt-8 border-t border-gold/25">
              <h3 className="font-serif text-2xl font-semibold text-forest mb-4">Recently Viewed</h3>
              <div className="flex gap-4 overflow-x-auto pb-2">
                {recentlyViewed.map((rv) => (
                  <div key={rv.id} className="w-40 shrink-0 editorial-card p-2">
                    <TemplateQuickViewTrigger slug={rv.slug} name={rv.name} onUse={() => handleStartTemplate(rv)} className="block w-full text-left">
                      <img src={rv.thumbnail_url} alt={rv.name} className="h-44 w-full rounded-lg object-cover" />
                      <p className="mt-2 truncate text-xs font-semibold text-forest">{rv.name}</p>
                    </TemplateQuickViewTrigger>
                    <TemplatePreviewButton slug={rv.slug} name={rv.name} variant="outline" className="mt-1 w-full" />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {quickTpl && (
        <TemplateQuickView
          key={quickTpl.slug}
          slug={quickTpl.slug}
          onClose={() => setQuickTpl(null)}
          onUse={() => handleStartTemplate(quickTpl)}
          priceLabel={quickTpl.is_premium ? formatMoneyMinor(quickTpl.price_minor, quickTpl.currency, currency) : "Free"}
        />
      )}

      {/* Compare Drawer */}
      <Drawer open={compareOpen} onClose={() => setCompareOpen(false)} title="Compare Templates">
        <div className="space-y-4">
          {compareList.map((c) => (
            <div key={c.id} className="rounded-xl border border-gold/30 p-3 space-y-2">
              <img src={c.thumbnail_url} alt={c.name} className="h-40 w-full rounded-lg object-cover" />
              <div className="font-serif text-xl font-semibold text-forest">{c.name}</div>
              <div className="text-xs text-charcoal/75">
                {c.category_name} · {c.state || c.country} · {c.religion}
              </div>
              <div className="text-xs font-semibold text-forest">
                {c.is_premium ? formatMoneyMinor(c.price_minor, c.currency, currency) : "Free"}
              </div>
              <div className="flex gap-2">
                <TemplatePreviewButton slug={c.slug} name={c.name} variant="outline" onUse={() => handleStartTemplate(c)} className="flex-1" />
                <Button size="sm" className="flex-1 whitespace-nowrap" onClick={() => handleStartTemplate(c)}>Use Template</Button>
              </div>
            </div>
          ))}
          {compareList.length > 0 && (
            <Button variant="ghost" size="sm" className="w-full" onClick={clearCompare}>Clear Comparison</Button>
          )}
        </div>
      </Drawer>

      {/* Mobile Filters Drawer */}
      <Drawer open={mobileFiltersOpen} onClose={() => setMobileFiltersOpen(false)} title="Filter Designs">
        <div className="space-y-5 pb-20">
          {renderFilterControls()}
          <div className="sticky bottom-0 -mx-6 -mb-6 border-t border-gold/25 bg-ivory-paper/95 p-4 backdrop-blur-md">
            <Button className="w-full" onClick={() => setMobileFiltersOpen(false)}>
              Show {meta?.total ?? items.length} Matching Templates
            </Button>
          </div>
        </div>
      </Drawer>
    </div>
  );
};
