import React, { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Search, Heart, Eye, Scale, X, SlidersHorizontal, Sparkles } from "lucide-react";
import { apiRequest } from "@/services/apiClient";
import { TemplateItem } from "@/types/api";
import { useAuthStore } from "@/stores/authStore";
import { useUiStore } from "@/stores/uiStore";
import { formatMoneyMinor } from "@/utils/i18n";
import { Badge, Button, Card, Drawer, EmptyState, Modal, Select, Skeleton } from "@/components/ui/DesignSystem";

export const TemplatesPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { user } = useAuthStore();
  const { currency, compareList, toggleCompare, clearCompare, recentlyViewed, addRecentlyViewed, pushToast } = useUiStore();

  const [searchInput, setSearchInput] = useState(searchParams.get("q") || "");
  const [debouncedQ, setDebouncedQ] = useState(searchParams.get("q") || "");
  const [previewTpl, setPreviewTpl] = useState<TemplateItem | null>(null);
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "mobile">("desktop");
  const [compareOpen, setCompareOpen] = useState(false);

  const [filters, setFilters] = useState({
    country: searchParams.get("country") || "",
    state: searchParams.get("state") || "",
    region: searchParams.get("region") || "",
    religion: searchParams.get("religion") || "",
    community: searchParams.get("community") || "",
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

  const { data: facets } = useQuery({
    queryKey: ["template-facets"],
    queryFn: () => apiRequest<any>("/templates/filters", { skipAuth: true }),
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
      navigate(`/builder/${res.data.id}`);
    },
    onError: (err: any) => {
      if (!user) {
        navigate("/login?next=/templates");
      } else {
        pushToast(err.message || "Could not start invitation", "error");
      }
    },
  });

  const updateFilter = (key: string, val: string) => {
    setFilters((prev) => ({ ...prev, [key]: val, page: 1 }));
  };

  const clearAll = () => {
    setSearchInput("");
    setDebouncedQ("");
    setSearchParams({});
    setFilters({
      country: "", state: "", region: "", religion: "", community: "", style: "",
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

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <Badge variant="gold">105+ Original Cultural Templates</Badge>
          <h1 className="mt-2 font-serif text-4xl font-semibold text-forest sm:text-5xl">Wedding Template Marketplace</h1>
          <p className="mt-1 text-sm text-charcoal/75">Search across Kerala Kasavu, South Indian temples, Royal North Indian palaces, 8 religions & Western estates.</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {compareList.length > 0 && (
            <Button variant="secondary" size="sm" onClick={() => setCompareOpen(true)}>
              <Scale className="h-4 w-4" /> Compare ({compareList.length})
            </Button>
          )}
          <div className="w-52">
            <Select value={filters.sort} onChange={(e) => updateFilter("sort", e.target.value)}>
              <option value="recommended">Sort: Recommended</option>
              <option value="popular">Most Popular</option>
              <option value="newest">Newest Added</option>
              <option value="featured">Featured Designs</option>
              <option value="alphabetical">Alphabetical (A-Z)</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </Select>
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
              <Link
                key={s.slug}
                to={`/templates/${s.slug}`}
                className="rounded-full border border-gold/30 bg-ivory-paper px-3 py-1 text-xs text-forest hover:bg-forest hover:text-ivory"
              >
                {s.name} {s.state ? `· ${s.state}` : ""}
              </Link>
            ))}
          </div>
        )}
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Multi-Facet Sidebar (All 15 Filters) */}
        <aside className="lg:col-span-3 space-y-4">
          <Card className="p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-gold/20 pb-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-forest">
                <SlidersHorizontal className="h-3.5 w-3.5" /> 15 Filters
              </span>
              {activeChips.length > 0 && (
                <button type="button" onClick={clearAll} className="text-xs font-medium text-red-700 hover:underline">
                  Clear All
                </button>
              )}
            </div>

            <Select label="Country" value={filters.country} onChange={(e) => updateFilter("country", e.target.value)}>
              <option value="">All Countries</option>
              {(f.countries || []).map((c: string) => <option key={c} value={c}>{c}</option>)}
            </Select>
            <Select label="Indian State" value={filters.state} onChange={(e) => updateFilter("state", e.target.value)}>
              <option value="">All States</option>
              {(f.states || []).map((s: string) => <option key={s} value={s}>{s}</option>)}
            </Select>
            <Select label="Region" value={filters.region} onChange={(e) => updateFilter("region", e.target.value)}>
              <option value="">All Regions</option>
              {(f.regions || []).map((r: string) => <option key={r} value={r}>{r}</option>)}
            </Select>
            <Select label="Religion" value={filters.religion} onChange={(e) => updateFilter("religion", e.target.value)}>
              <option value="">All Religions</option>
              {(f.religions || []).map((r: string) => <option key={r} value={r}>{r}</option>)}
            </Select>
            <Select label="Community" value={filters.community} onChange={(e) => updateFilter("community", e.target.value)}>
              <option value="">All Communities</option>
              {(f.communities || []).map((c: string) => <option key={c} value={c}>{c}</option>)}
            </Select>
            <Select label="Wedding Style" value={filters.style} onChange={(e) => updateFilter("style", e.target.value)}>
              <option value="">All Styles</option>
              {(f.styles || []).map((s: string) => <option key={s} value={s}>{s}</option>)}
            </Select>
            <Select label="Colour Palette" value={filters.color} onChange={(e) => updateFilter("color", e.target.value)}>
              <option value="">All Colours</option>
              {(f.colors || []).map((c: string) => <option key={c} value={c}>{c}</option>)}
            </Select>
            <Select label="Design Theme / Motif" value={filters.theme} onChange={(e) => updateFilter("theme", e.target.value)}>
              <option value="">All Motifs</option>
              {(f.themes || []).map((t: string) => <option key={t} value={t}>{t}</option>)}
            </Select>
            <Select label="Tradition / Modern" value={filters.tradition_type} onChange={(e) => updateFilter("tradition_type", e.target.value)}>
              <option value="">All</option>
              <option value="traditional">Traditional</option>
              <option value="modern">Modern</option>
              <option value="fusion">Fusion</option>
            </Select>
            <Select label="Luxury / Budget Tier" value={filters.luxury_tier} onChange={(e) => updateFilter("luxury_tier", e.target.value)}>
              <option value="">All Tiers</option>
              <option value="royal">Royal</option>
              <option value="luxury">Luxury</option>
              <option value="standard">Standard</option>
              <option value="budget">Budget</option>
            </Select>
            <Select label="Wedding Type" value={filters.wedding_type} onChange={(e) => updateFilter("wedding_type", e.target.value)}>
              <option value="">All Wedding Types</option>
              {(f.wedding_types || []).map((w: string) => <option key={w} value={w}>{w}</option>)}
            </Select>
            <Select label="Orientation" value={filters.orientation} onChange={(e) => updateFilter("orientation", e.target.value)}>
              <option value="">All Orientations</option>
              <option value="portrait">Portrait</option>
              <option value="square">Square</option>
              <option value="responsive">Responsive</option>
            </Select>
            <Select label="Free / Premium" value={filters.is_premium} onChange={(e) => updateFilter("is_premium", e.target.value)}>
              <option value="">All Pricing</option>
              <option value="false">Free</option>
              <option value="true">Premium</option>
            </Select>

            <div className="space-y-2 pt-2 text-xs">
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={filters.newly_added === "true"} onChange={(e) => updateFilter("newly_added", e.target.checked ? "true" : "")} />
                Newly Added
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={filters.most_popular === "true"} onChange={(e) => updateFilter("most_popular", e.target.checked ? "true" : "")} />
                Most Popular (Score 88+)
              </label>
            </div>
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
                      <Link to={`/templates/${tpl.slug}`} onClick={() => addRecentlyViewed(tpl)}>
                        <img src={tpl.thumbnail_url} alt={tpl.name} className="h-72 w-full object-cover transition-transform duration-500 group-hover:scale-105" loading="lazy" />
                      </Link>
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
                      <h3 className="font-serif text-xl font-semibold text-forest truncate">{tpl.name}</h3>
                      <p className="text-xs text-charcoal/70">{tpl.category_name}</p>
                      <div className="flex flex-wrap gap-1">
                        {tpl.state && <Badge>{tpl.state}</Badge>}
                        {tpl.religion && <Badge variant="sage">{tpl.religion}</Badge>}
                      </div>
                    </div>
                  </div>
                  <div className="border-t border-gold/20 p-3 flex items-center justify-between gap-2">
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          addRecentlyViewed(tpl);
                          setPreviewTpl(tpl);
                        }}
                      >
                        <Eye className="h-3.5 w-3.5" /> Preview
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => toggleCompare(tpl)}>
                        <Scale className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                    <Button size="sm" onClick={() => useTemplateMutation.mutate(tpl)}>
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
                  <Link key={rv.id} to={`/templates/${rv.slug}`} className="w-40 shrink-0 editorial-card p-2">
                    <img src={rv.thumbnail_url} alt={rv.name} className="h-44 w-full rounded-lg object-cover" />
                    <p className="mt-2 truncate text-xs font-semibold text-forest">{rv.name}</p>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Quick Preview Modal */}
      <Modal open={!!previewTpl} onClose={() => setPreviewTpl(null)} title={previewTpl?.name || "Template Preview"} size="xl">
        {previewTpl && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex gap-2">
                <Button size="sm" variant={previewDevice === "desktop" ? "primary" : "outline"} onClick={() => setPreviewDevice("desktop")}>Desktop</Button>
                <Button size="sm" variant={previewDevice === "mobile" ? "primary" : "outline"} onClick={() => setPreviewDevice("mobile")}>Mobile</Button>
              </div>
              <Button onClick={() => useTemplateMutation.mutate(previewTpl)}>Use This Template</Button>
            </div>
            <div className="flex justify-center rounded-2xl bg-ivory-warm p-4">
              <img
                src={previewDevice === "desktop" ? previewTpl.preview_desktop_url : previewTpl.preview_mobile_url}
                alt={previewTpl.name}
                className={previewDevice === "desktop" ? "max-h-[60vh] rounded-xl shadow-lg" : "h-[62vh] rounded-3xl border-4 border-charcoal shadow-xl"}
              />
            </div>
          </div>
        )}
      </Modal>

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
              <Button size="sm" className="w-full" onClick={() => useTemplateMutation.mutate(c)}>Use Template</Button>
            </div>
          ))}
          {compareList.length > 0 && (
            <Button variant="ghost" size="sm" className="w-full" onClick={clearCompare}>Clear Comparison</Button>
          )}
        </div>
      </Drawer>
    </div>
  );
};
