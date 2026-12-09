import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowDown,
  ArrowUp,
  ChevronDown,
  CreditCard,
  Download,
  Eye,
  Globe,
  History,
  Image as ImageIcon,
  Maximize2,
  Monitor,
  Music,
  Palette,
  Plus,
  QrCode,
  Settings,
  Share2,
  Smartphone,
  Tablet,
  Trash2,
  Users,
} from "lucide-react";
import { apiDownload, apiRequest } from "@/services/apiClient";
import { useAuthStore } from "@/stores/authStore";
import {
  createDefaultInvitationDraft,
  DEFAULT_SCHEDULE_ENTRIES,
  GiftMethodItem,
  ScheduleEntry,
  useLocalDraftStore,
} from "@/stores/localDraftStore";
import { useUiStore } from "@/stores/uiStore";
import { InvitationData, InvitationEventItem, TemplateItem } from "@/types/api";
import { formatMoneyMinor } from "@/utils/i18n";
import { ConfigurableInvitationView } from "@/components/invitation/ConfigurableInvitationView";
import { ContextualAuthModal } from "@/components/auth/ContextualAuthModal";
import {
  CardLanguagesModal,
  GiftMethodModal,
  InvitationMembersModal,
  MusicPickerModal,
  OnboardingTourCard,
  PublishedShareModal,
  ReviewDetailsModal,
  TemplateSwitcherModal,
} from "@/features/invitations/EditorModals";
import { Badge, Button, Card, Input, Modal, Select, Textarea } from "@/components/ui/DesignSystem";

const DRESS_CODE_SUGGESTIONS = [
  { label: "Black", hex: "#1F1F1F" },
  { label: "White", hex: "#FAF8F5" },
  { label: "Beige", hex: "#DFD3C3" },
  { label: "Sage", hex: "#A8B5A0" },
  { label: "Dusty Blue", hex: "#7C98AB" },
];

export const InvitationBuilderPage: React.FC = () => {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const templateParam = searchParams.get("template") || "magnolia-vow-green";
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { user, accessToken } = useAuthStore();
  const { drafts, upsertDraft, tourDismissed, dismissTour } = useLocalDraftStore();
  const { pushToast, currency } = useUiStore();

  const isLocalDraft = !id || id.startsWith("local-") || !accessToken;
  const [draft, setDraft] = useState<InvitationData | null>(null);
  const [saveLabel, setSaveLabel] = useState("Saved automatically");

  const [mode, setMode] = useState<"edit" | "preview">("edit");
  const [device, setDevice] = useState<"mobile" | "tablet" | "desktop">("mobile");
  const [fullscreenPreview, setFullscreenPreview] = useState(false);

  const [tourStep, setTourStep] = useState(tourDismissed ? 0 : 1);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [langModalOpen, setLangModalOpen] = useState(false);
  const [membersModalOpen, setMembersModalOpen] = useState(false);
  const [musicModalOpen, setMusicModalOpen] = useState(false);
  const [giftModalOpen, setGiftModalOpen] = useState(false);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<"login" | "publish">("login");
  const [checkoutModalOpen, setCheckoutModalOpen] = useState(false);
  const [mapEditOpen, setMapEditOpen] = useState(false);
  const [videoGuideOpen, setVideoGuideOpen] = useState(false);
  const [customDressHex, setCustomDressHex] = useState("#e8b7b7");
  const [couponCode, setCouponCode] = useState("");
  const [selectedPlanId, setSelectedPlanId] = useState("");
  const [pendingPublishAfterLogin, setPendingPublishAfterLogin] = useState(false);

  const saveTimerRef = useRef<any>(null);
  const createdDraftRef = useRef(false);

  // Load cloud invitation if authenticated and non-local UUID
  const { data: cloudInvRes } = useQuery({
    queryKey: ["invitation-detail", id],
    enabled: Boolean(id && !id.startsWith("local-") && accessToken),
    queryFn: () => apiRequest<InvitationData>(`/invitations/${id}`),
  });

  // Load requested template if creating/hydrating a local guest draft
  const { data: seedTplRes } = useQuery({
    queryKey: ["template-for-draft", templateParam],
    enabled: Boolean(isLocalDraft && (!id || !drafts[id])),
    queryFn: () => apiRequest<TemplateItem>(`/templates/${templateParam}`, { skipAuth: true }),
  });

  const { data: plansRes } = useQuery({
    queryKey: ["pricing-plans"],
    queryFn: () => apiRequest<any[]>("/payments/plans", { skipAuth: true }),
  });

  const { data: versionsRes } = useQuery({
    queryKey: ["invitation-versions", id],
    enabled: Boolean(id && !id.startsWith("local-") && accessToken),
    queryFn: () => apiRequest<any[]>(`/invitations/${id}/versions`),
  });

  useEffect(() => {
    if (cloudInvRes?.data) {
      setDraft(cloudInvRes.data);
      return;
    }
    if (id && drafts[id]) {
      setDraft(drafts[id]);
      return;
    }
    if (seedTplRes?.data && !createdDraftRef.current) {
      // Create the guest draft once; without an id in the URL every store update would mint another draft.
      createdDraftRef.current = true;
      const fresh = createDefaultInvitationDraft(seedTplRes.data, id?.startsWith("local-") ? id : undefined);
      upsertDraft(fresh);
      setDraft(fresh);
      if (!id) {
        navigate(`/edit/${fresh.id}?template=${encodeURIComponent(templateParam)}`, { replace: true });
      }
    }
  }, [cloudInvRes, id, drafts, seedTplRes]);

  useEffect(() => {
    if (plansRes?.data?.length && !selectedPlanId) {
      const std = plansRes.data.find((p) => p.code === "standard_invite") || plansRes.data[1] || plansRes.data[0];
      if (std) setSelectedPlanId(std.id);
    }
  }, [plansRes, selectedPlanId]);

  const cloudSaveMutation = useMutation({
    mutationFn: (d: InvitationData) =>
      apiRequest<InvitationData>(`/invitations/${d.id}`, {
        method: "PUT",
        body: JSON.stringify({
          title: d.title,
          slug: d.slug,
          wedding_category: d.wedding_category,
          religion_style: d.religion_style,
          invitation_language: d.invitation_language,
          time_format: d.time_format,
          wedding_date: d.wedding_date,
          couple_details: d.couple_details,
          family_details: d.family_details,
          music: d.music,
          customisations: d.customisations,
          sections: d.sections,
          events: d.events,
        }),
      }),
    onSuccess: (res) => {
      setSaveLabel("Saved to cloud");
      qc.setQueryData(["invitation-detail", res.data.id], res);
    },
  });

  // Auto-save helper triggered on every form edit
  const updateDraft = (updater: (prev: InvitationData) => InvitationData) => {
    setDraft((prev) => {
      if (!prev) return prev;
      const next = updater(prev);
      if (next.id.startsWith("local-") || !accessToken) {
        upsertDraft(next);
        setSaveLabel("Saved on this device");
      } else {
        setSaveLabel("Saving...");
        clearTimeout(saveTimerRef.current);
        saveTimerRef.current = setTimeout(() => cloudSaveMutation.mutate(next), 700);
      }
      return next;
    });
  };

  const updateCustomStyle = (patch: Record<string, any>) => {
    updateDraft((prev) => ({
      ...prev,
      customisations: {
        ...prev.customisations,
        custom_styles: { ...(prev.customisations.custom_styles || {}), ...patch },
      },
    }));
  };

  const isSecVisible = (key: string) => {
    const found = draft?.sections.find((s) => s.section_key === key);
    return found ? found.is_visible : true;
  };

  const toggleSecVisible = (key: string, visible: boolean) => {
    updateDraft((prev) => {
      const exists = prev.sections.some((s) => s.section_key === key);
      const nextSections = exists
        ? prev.sections.map((s) => (s.section_key === key ? { ...s, is_visible: visible } : s))
        : [...prev.sections, { section_key: key, is_visible: visible, title_override: null, background_override: null, sort_order: prev.sections.length, config_json: {} }];
      return { ...prev, sections: nextSections };
    });
  };

  const handleSwitchTemplate = async (tpl: TemplateItem) => {
    setSwitcherOpen(false);
    if (!draft) return;
    if (draft.id.startsWith("local-") || !accessToken) {
      const defaultPal = tpl.palettes?.[0];
      updateDraft((prev) => ({
        ...prev,
        template: {
          id: tpl.id,
          code: tpl.code,
          slug: tpl.slug,
          name: tpl.name,
          thumbnail_url: tpl.thumbnail_url,
          is_premium: tpl.is_premium,
          design_config: tpl.design_config || {},
          supported_sections: tpl.supported_sections || [],
          palettes: tpl.palettes || [],
          assets: Object.fromEntries((tpl.assets || []).map((a) => [a.asset_type, a.public_url])),
        },
        customisations: {
          ...prev.customisations,
          primary_color: defaultPal?.primary_hex || prev.customisations.primary_color,
          secondary_color: defaultPal?.secondary_hex || prev.customisations.secondary_color,
          accent_color: defaultPal?.accent_hex || prev.customisations.accent_color,
          background_color: defaultPal?.background_hex || prev.customisations.background_color,
          decorative_motif: tpl.design_config?.motif || prev.customisations.decorative_motif,
        },
      }));
      pushToast(`Switched to ${tpl.name}. All content preserved!`, "success");
    } else {
      const res = await apiRequest<InvitationData>(`/invitations/${draft.id}/switch-template`, {
        method: "POST",
        body: JSON.stringify({ template_id: tpl.id }),
      });
      setDraft(res.data);
      pushToast(`Switched to ${tpl.name} with all content preserved!`, "success");
    }
  };

  const executePublishOrTrial = async (targetId: string) => {
    try {
      const res = await apiRequest<InvitationData>(`/invitations/${targetId}/publish`, {
        method: "POST",
        body: JSON.stringify({ start_trial: true }),
      });
      setDraft(res.data);
      setShareModalOpen(true);
      pushToast("Invitation published! 3-day free trial (20 guests) activated.", "success");
    } catch (err: any) {
      pushToast(err.message || "Could not publish", "error");
    }
  };

  const handlePublishFlow = async () => {
    setReviewModalOpen(false);
    if (!draft) return;
    if (!accessToken || draft.id.startsWith("local-")) {
      setPendingPublishAfterLogin(true);
      setAuthModalMode("publish");
      setAuthModalOpen(true);
      return;
    }
    await executePublishOrTrial(draft.id);
  };

  const handlePhotoFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).slice(0, 20);
    if (!files.length || !draft) return;
    if (draft.id.startsWith("local-") || !accessToken) {
      for (const f of files) {
        const reader = new FileReader();
        reader.onload = () => {
          updateDraft((prev) => ({
            ...prev,
            photos: [
              ...prev.photos,
              {
                id: `local-ph-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                url: String(reader.result),
                caption: f.name.replace(/\.[^.]+$/, ""),
                is_cover: prev.photos.length === 0,
                sort_order: prev.photos.length,
              },
            ],
          }));
        };
        reader.readAsDataURL(f);
      }
      pushToast(`${files.length} photo(s) added locally.`, "success");
      return;
    }
    for (const f of files) {
      const fd = new FormData();
      fd.append("file", f);
      fd.append("caption", f.name.replace(/\.[^.]+$/, ""));
      const res = await apiRequest<any>(`/invitations/${draft.id}/photos`, { method: "POST", body: fd });
      updateDraft((prev) => ({ ...prev, photos: [...prev.photos, res.data] }));
    }
    pushToast(`${files.length} photo(s) uploaded.`, "success");
  };

  const handleCheckout = async () => {
    if (!draft || draft.id.startsWith("local-") || !accessToken) {
      setCheckoutModalOpen(false);
      setAuthModalMode("publish");
      setAuthModalOpen(true);
      return;
    }
    try {
      const orderRes = await apiRequest<any>("/payments/create-order", {
        method: "POST",
        body: JSON.stringify({
          entity_type: "invitation",
          entity_id: draft.id,
          plan_id: selectedPlanId || null,
          coupon_code: couponCode || null,
        }),
      });
      const ord = orderRes.data;
      if (ord.status === "paid" || ord.total_minor === 0) {
        pushToast("Invitation unlocked forever!", "success");
        setCheckoutModalOpen(false);
        qc.invalidateQueries({ queryKey: ["invitation-detail", draft.id] });
        return;
      }
      if ((window as any).Razorpay && ord.razorpay_key_id) {
        const rzp = new (window as any).Razorpay({
          key: ord.razorpay_key_id,
          amount: ord.total_minor,
          currency: ord.currency,
          name: "Pranaya Studio",
          order_id: ord.gateway_order_id,
          handler: async (resp: any) => {
            await apiRequest("/payments/verify", {
              method: "POST",
              body: JSON.stringify({
                payment_order_id: ord.payment_order_id,
                razorpay_order_id: resp.razorpay_order_id,
                razorpay_payment_id: resp.razorpay_payment_id,
                razorpay_signature: resp.razorpay_signature,
              }),
            });
            pushToast("Payment verified! Unlimited guests & PNG/MP4 exports unlocked.", "success");
            setCheckoutModalOpen(false);
            qc.invalidateQueries({ queryKey: ["invitation-detail", draft.id] });
          },
        });
        rzp.open();
      } else {
        pushToast(`Order ${ord.order_reference} ready. Add RAZORPAY_KEY_ID in .env for live modal.`, "info");
      }
    } catch (err: any) {
      pushToast(err.message || "Checkout failed", "error");
    }
  };

  if (!draft) return <div className="p-16 text-center text-charcoal/70">Preparing Studio Editor...</div>;

  const cs = draft.customisations.custom_styles || {};
  const supportsHeroPhoto = Boolean(draft.template?.design_config?.supports_hero_photo);
  const giftMethods: GiftMethodItem[] = cs.gift_methods || [];
  const scheduleItems: ScheduleEntry[] = cs.schedule_items || DEFAULT_SCHEDULE_ENTRIES;
  const dressColors: string[] = cs.dress_code_colors || [];
  const previewWidth = device === "mobile" ? "max-w-[400px]" : device === "tablet" ? "max-w-[700px]" : "max-w-full";

  const applyPreset = (preset: "wedding_reception" | "celebration_party" | "engagement_party") => {
    const map = {
      wedding_reception: {
        ceremony_heading: "CEREMONY INFO",
        reception_heading: "RECEPTION INFO",
        venue_heading: "Wedding Reception Venue",
        announcement: "WE JOYFULLY ANNOUNCE\nTHE WEDDING OF OUR CHILDREN",
      },
      celebration_party: {
        ceremony_heading: "EVENT INFO",
        reception_heading: "CELEBRATION PARTY INFO",
        venue_heading: "Celebration Party Venue",
        announcement: "WE JOYFULLY ANNOUNCE\nTHE CELEBRATION OF OUR UNION",
      },
      engagement_party: {
        ceremony_heading: "ENGAGEMENT CEREMONY INFO",
        reception_heading: "ENGAGEMENT PARTY INFO",
        venue_heading: "Engagement Party Venue",
        announcement: "WE JOYFULLY ANNOUNCE\nTHE ENGAGEMENT OF OUR CHILDREN",
      },
    }[preset];
    updateDraft((prev) => ({
      ...prev,
      couple_details: { ...prev.couple_details, invitation_wording: map.announcement },
      customisations: {
        ...prev.customisations,
        custom_styles: {
          ...(prev.customisations.custom_styles || {}),
          reception_preset: preset,
          ceremony_heading: map.ceremony_heading,
          reception_heading: map.reception_heading,
          venue_heading: map.venue_heading,
        },
      },
    }));
  };

  return (
    <div className="min-h-screen bg-ivory">
      {/* STICKY EDITOR ACTION BAR */}
      <div className="sticky top-[68px] z-30 border-b border-gold/25 bg-ivory-paper/95 px-4 py-2.5 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          {/* Left: Back + Template Switcher + Settings Gear */}
          <div className="flex items-center gap-2">
            <Link to="/dashboard" title="Back to invitation list" className="rounded-full p-2 text-forest hover:bg-forest/10">
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={() => setSwitcherOpen(true)}
              className="flex items-center gap-2 rounded-xl border border-gold/40 bg-white px-2.5 py-1.5 text-xs font-semibold text-forest hover:border-forest"
            >
              {draft.template?.thumbnail_url && (
                <img src={draft.template.thumbnail_url} alt="" className="h-6 w-5 rounded object-cover" />
              )}
              <span className="max-w-[140px] truncate">{draft.template?.name || "Template"}</span>
              <ChevronDown className="h-3.5 w-3.5" />
            </button>

            <div className="relative">
              <button
                type="button"
                aria-label="Settings"
                onClick={() => setSettingsOpen(!settingsOpen)}
                className="rounded-xl border border-gold/30 bg-white p-2 text-forest hover:bg-ivory-warm"
              >
                <Settings className="h-4 w-4" />
              </button>
              {settingsOpen && (
                <div className="absolute left-0 mt-2 w-64 rounded-2xl border border-gold/30 bg-white p-2 shadow-xl z-40">
                  <button
                    type="button"
                    onClick={() => { setSettingsOpen(false); setLangModalOpen(true); }}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs hover:bg-ivory-warm"
                  >
                    <div>
                      <div className="font-semibold text-forest">Card language</div>
                      <div className="text-[11px] text-charcoal/65">Change or add up to 22 languages</div>
                    </div>
                    <Badge variant="gold">{draft.invitation_language.toUpperCase()}</Badge>
                  </button>
                  <button
                    type="button"
                    onClick={() => { setSettingsOpen(false); setMembersModalOpen(true); }}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs hover:bg-ivory-warm"
                  >
                    <div>
                      <div className="font-semibold text-forest">Members</div>
                      <div className="text-[11px] text-charcoal/65">Invite partner to co-edit</div>
                    </div>
                    <Users className="h-4 w-4 text-forest" />
                  </button>
                </div>
              )}
            </div>

            <span className="hidden md:inline-block text-[11px] text-charcoal/60 ml-1">
              {saveLabel}
              {(!user || draft.id.startsWith("local-")) && (
                <>
                  {" · "}
                  <button
                    type="button"
                    onClick={() => { setAuthModalMode("login"); setAuthModalOpen(true); }}
                    className="font-semibold text-forest underline"
                  >
                    Log in to save permanently
                  </button>
                </>
              )}
            </span>
          </div>

          {/* Center: Edit | Preview Segmented Pill */}
          <div className="flex rounded-full border border-gold/40 bg-white p-1">
            <button
              type="button"
              onClick={() => setMode("edit")}
              className={`rounded-full px-4 py-1 text-xs font-semibold transition-colors ${mode === "edit" ? "bg-forest text-ivory" : "text-charcoal/75"}`}
            >
              Edit
            </button>
            <button
              type="button"
              onClick={() => setMode("preview")}
              className={`rounded-full px-4 py-1 text-xs font-semibold transition-colors ${mode === "preview" ? "bg-forest text-ivory" : "text-charcoal/75"}`}
            >
              <Eye className="mr-1 inline h-3.5 w-3.5" /> Preview
            </button>
          </div>

          {/* Right: Publish or Share */}
          <div className="flex items-center gap-2">
            {draft.status === "published" ? (
              <Button size="sm" onClick={() => setShareModalOpen(true)}>
                <Share2 className="h-3.5 w-3.5" /> Share
              </Button>
            ) : (
              <Button size="sm" onClick={() => setReviewModalOpen(true)}>
                <Globe className="h-3.5 w-3.5" /> Publish
              </Button>
            )}
          </div>
        </div>

        {/* Trial Quota Pill when active */}
        {draft.is_trial && !draft.is_paid && (
          <div className="mx-auto mt-2 flex max-w-7xl items-center justify-between rounded-xl bg-sage-soft/50 px-4 py-1.5 text-xs text-forest">
            <span>
              <strong>Free Trial Active:</strong> {draft.trial_views_used ?? 0}/{draft.trial_guest_limit ?? 20} free guests · 3-day preview window
            </span>
            <button type="button" onClick={() => setCheckoutModalOpen(true)} className="font-semibold underline">
              Upgrade for Forever Access & PNG/MP4 Exports
            </button>
          </div>
        )}
      </div>

      {/* MAIN CONTENT: EDIT FORM + LIVE PREVIEW */}
      <div className="mx-auto max-w-7xl px-4 py-6">
        {mode === "preview" ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-2xl border border-gold/25 bg-white px-4 py-2">
              <span className="text-xs font-semibold text-forest">Interactive Preview ({draft.template?.name})</span>
              <div className="flex gap-1.5">
                <Button size="sm" variant={device === "mobile" ? "primary" : "ghost"} onClick={() => setDevice("mobile")}><Smartphone className="h-4 w-4" /></Button>
                <Button size="sm" variant={device === "tablet" ? "primary" : "ghost"} onClick={() => setDevice("tablet")}><Tablet className="h-4 w-4" /></Button>
                <Button size="sm" variant={device === "desktop" ? "primary" : "ghost"} onClick={() => setDevice("desktop")}><Monitor className="h-4 w-4" /></Button>
                <Button size="sm" variant="ghost" onClick={() => setFullscreenPreview(true)}><Maximize2 className="h-4 w-4" /></Button>
              </div>
            </div>
            <div className="flex justify-center rounded-3xl border border-gold/25 bg-ivory-warm p-4">
              <div className={`w-full transition-all ${previewWidth}`}>
                <ConfigurableInvitationView invitation={draft} />
              </div>
            </div>
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-12">
            {/* LEFT: ALL 15 STRUCTURED EDITOR SECTIONS */}
            <div className="lg:col-span-6 space-y-5">
              {/* Local Device Warning Banner when guest */}
              {(!user || draft.id.startsWith("local-")) && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-blue-200 bg-blue-50 px-4 py-3 text-xs text-blue-900">
                  <span>Saved locally on this device only. Log in anytime to save permanently & publish.</span>
                  <Button size="sm" onClick={() => { setAuthModalMode("login"); setAuthModalOpen(true); }}>Log In</Button>
                </div>
              )}

              {/* 1. BASIC INFORMATION */}
              <Card className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-serif text-2xl font-semibold text-forest">1. Basic Information</h2>
                  <div className="flex items-center gap-1 rounded-full border border-gold/30 p-0.5 text-xs">
                    <button type="button" onClick={() => updateCustomStyle({ opening_words_mode: "default" })} className={`rounded-full px-2.5 py-1 ${cs.opening_words_mode !== "custom" ? "bg-forest text-ivory" : ""}`}>Default</button>
                    <button type="button" onClick={() => updateCustomStyle({ opening_words_mode: "custom" })} className={`rounded-full px-2.5 py-1 ${cs.opening_words_mode === "custom" ? "bg-forest text-ivory" : ""}`}>Custom</button>
                  </div>
                </div>
                {cs.opening_words_mode !== "custom" ? (
                  <div className="rounded-xl bg-ivory-warm px-3.5 py-2.5 text-xs text-charcoal/80">
                    Using template's wording: <strong>“WELCOME TO OUR WEDDING”</strong>
                  </div>
                ) : (
                  <Textarea label="Opening Words" rows={2} value={cs.opening_words || ""} onChange={(e) => updateCustomStyle({ opening_words: e.target.value })} />
                )}

                <div className="grid grid-cols-2 gap-3">
                  <Input
                    label="Groom's Full Name"
                    placeholder="e.g. John Smith"
                    value={draft.couple_details.groom_full_name}
                    onChange={(e) => {
                      const val = e.target.value;
                      updateDraft((p) => ({
                        ...p,
                        couple_details: {
                          ...p.couple_details,
                          groom_full_name: val,
                          groom_display_name: p.couple_details.groom_display_name || val.split(" ")[0] || val,
                        },
                      }));
                    }}
                  />
                  <Input
                    label="Bride's Full Name"
                    placeholder="e.g. Jane Doe"
                    value={draft.couple_details.bride_full_name}
                    onChange={(e) => {
                      const val = e.target.value;
                      updateDraft((p) => ({
                        ...p,
                        couple_details: {
                          ...p.couple_details,
                          bride_full_name: val,
                          bride_display_name: p.couple_details.bride_display_name || val.split(" ")[0] || val,
                        },
                      }));
                    }}
                  />
                  <div className="space-y-1">
                    <Input label="Groom's Short Name" value={draft.couple_details.groom_display_name} onChange={(e) => updateDraft((p) => ({ ...p, couple_details: { ...p.couple_details, groom_display_name: e.target.value } }))} />
                    <button type="button" onClick={() => updateDraft((p) => ({ ...p, couple_details: { ...p.couple_details, groom_display_name: p.couple_details.groom_full_name.split(" ")[0] || "" } }))} className="text-[11px] text-forest hover:underline">Reset to default</button>
                  </div>
                  <div className="space-y-1">
                    <Input label="Bride's Short Name" value={draft.couple_details.bride_display_name} onChange={(e) => updateDraft((p) => ({ ...p, couple_details: { ...p.couple_details, bride_display_name: e.target.value } }))} />
                    <button type="button" onClick={() => updateDraft((p) => ({ ...p, couple_details: { ...p.couple_details, bride_display_name: p.couple_details.bride_full_name.split(" ")[0] || "" } }))} className="text-[11px] text-forest hover:underline">Reset to default</button>
                  </div>
                  <Input label="Groom Birth Order" value={cs.groom_birth_order || "Groom"} onChange={(e) => updateCustomStyle({ groom_birth_order: e.target.value })} />
                  <Input label="Bride Birth Order" value={cs.bride_birth_order || "Bride"} onChange={(e) => updateCustomStyle({ bride_birth_order: e.target.value })} />
                </div>

                <div>
                  <span className="block text-[11px] font-semibold uppercase tracking-wider text-charcoal/70 mb-1.5">Display Order</span>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <button type="button" onClick={() => updateCustomStyle({ display_order: "groom_first" })} className={`rounded-xl border py-2 font-medium ${cs.display_order !== "bride_first" ? "border-forest bg-forest text-ivory" : "border-gold/30 bg-white"}`}>
                      Groom's family first
                    </button>
                    <button type="button" onClick={() => updateCustomStyle({ display_order: "bride_first" })} className={`rounded-xl border py-2 font-medium ${cs.display_order === "bride_first" ? "border-forest bg-forest text-ivory" : "border-gold/30 bg-white"}`}>
                      Bride's family first
                    </button>
                  </div>
                </div>
              </Card>

              {/* TEMPLATE-CONDITIONAL: HERO PHOTO */}
              {supportsHeroPhoto && (
                <Card className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="font-serif text-2xl font-semibold text-forest">Hero Photo (Cover Style)</h2>
                    <label className="text-xs flex items-center gap-1.5">
                      <input type="checkbox" checked={isSecVisible("hero")} onChange={(e) => toggleSecVisible("hero", e.target.checked)} /> Show
                    </label>
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const reader = new FileReader();
                      reader.onload = () => updateCustomStyle({ hero_photo_url: String(reader.result) });
                      reader.readAsDataURL(f);
                    }}
                    className="text-xs"
                  />
                </Card>
              )}

              {/* 2. FAMILY INFORMATION */}
              <Card className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-serif text-2xl font-semibold text-forest">2. Family Information</h2>
                  <label className="text-xs flex items-center gap-1.5">
                    <input type="checkbox" checked={draft.family_details.show_family_section} onChange={(e) => updateDraft((p) => ({ ...p, family_details: { ...p.family_details, show_family_section: e.target.checked } }))} /> Show
                  </label>
                </div>
                {draft.family_details.show_family_section && (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2.5 rounded-xl bg-ivory-warm p-3">
                      <p className="text-xs font-semibold text-forest">Groom's Family</p>
                      <Input label="Parent Title" value={cs.groom_parent_title || "Mr. & Mrs."} onChange={(e) => updateCustomStyle({ groom_parent_title: e.target.value })} />
                      <Input label="Father" placeholder="e.g. Robert Smith" value={draft.family_details.groom_father_name || ""} onChange={(e) => updateDraft((p) => ({ ...p, family_details: { ...p.family_details, groom_father_name: e.target.value } }))} />
                      <Input label="Mother" placeholder="e.g. Mary Smith" value={draft.family_details.groom_mother_name || ""} onChange={(e) => updateDraft((p) => ({ ...p, family_details: { ...p.family_details, groom_mother_name: e.target.value } }))} />
                      <Textarea label="Family Address" rows={2} value={draft.family_details.groom_family_address || ""} onChange={(e) => updateDraft((p) => ({ ...p, family_details: { ...p.family_details, groom_family_address: e.target.value } }))} />
                    </div>
                    <div className="space-y-2.5 rounded-xl bg-ivory-warm p-3">
                      <p className="text-xs font-semibold text-forest">Bride's Family</p>
                      <Input label="Parent Title" value={cs.bride_parent_title || "Mr. & Mrs."} onChange={(e) => updateCustomStyle({ bride_parent_title: e.target.value })} />
                      <Input label="Father" placeholder="e.g. James Doe" value={draft.family_details.bride_father_name || ""} onChange={(e) => updateDraft((p) => ({ ...p, family_details: { ...p.family_details, bride_father_name: e.target.value } }))} />
                      <Input label="Mother" placeholder="e.g. Sarah Doe" value={draft.family_details.bride_mother_name || ""} onChange={(e) => updateDraft((p) => ({ ...p, family_details: { ...p.family_details, bride_mother_name: e.target.value } }))} />
                      <Textarea label="Family Address" rows={2} value={draft.family_details.bride_family_address || ""} onChange={(e) => updateDraft((p) => ({ ...p, family_details: { ...p.family_details, bride_family_address: e.target.value } }))} />
                    </div>
                  </div>
                )}
              </Card>

              {/* 3. ANNOUNCEMENT */}
              <Card className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-serif text-2xl font-semibold text-forest">3. Announcement</h2>
                  <label className="text-xs flex items-center gap-1.5">
                    <input type="checkbox" checked={isSecVisible("story")} onChange={(e) => toggleSecVisible("story", e.target.checked)} /> Show
                  </label>
                </div>
                <Textarea label="Custom message (leave empty to hide)" rows={2} value={draft.couple_details.invitation_wording || ""} onChange={(e) => updateDraft((p) => ({ ...p, couple_details: { ...p.couple_details, invitation_wording: e.target.value } }))} />
              </Card>

              {/* 4. CEREMONY (MULTI-CEREMONY) */}
              <Card className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-serif text-2xl font-semibold text-forest">4. Ceremony Info</h2>
                  <Button
                    size="sm"
                    onClick={() =>
                      updateDraft((p) => ({
                        ...p,
                        events: [
                          ...p.events,
                          {
                            id: `ceremony-${Date.now()}`,
                            event_type: "ceremony",
                            event_name: "WEDDING CEREMONY AT\nFAMILY HOME",
                            event_date: p.wedding_date || "2027-01-16",
                            start_time: "09:00",
                            end_time: "",
                            venue_name: "Family Home",
                            address: "",
                            google_maps_url: "",
                            description: "",
                            dress_code: "",
                            rsvp_enabled: true,
                            sort_order: p.events.length,
                          },
                        ],
                      }))
                    }
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Ceremony
                  </Button>
                </div>
                <Input label="Section Heading" value={cs.ceremony_heading || "CEREMONY INFO"} onChange={(e) => updateCustomStyle({ ceremony_heading: e.target.value })} />
                {draft.events.map((ev, idx) => (
                  <div key={ev.id || idx} className="rounded-xl border border-gold/30 bg-white p-3.5 space-y-2.5">
                    <div className="flex justify-between items-center text-xs">
                      <strong className="text-forest">Ceremony {idx + 1}</strong>
                      <button type="button" onClick={() => updateDraft((p) => ({ ...p, events: p.events.filter((_, i) => i !== idx) }))} className="text-red-600 hover:underline">Remove ceremony</button>
                    </div>
                    <Textarea
                      label="Ceremony Title"
                      rows={2}
                      value={ev.event_name}
                      onChange={(e) => {
                        const next = [...draft.events];
                        next[idx] = { ...ev, event_name: e.target.value };
                        updateDraft((p) => ({ ...p, events: next }));
                      }}
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <Input label="Date" type="date" value={ev.event_date || ""} onChange={(e) => {
                        const next = [...draft.events];
                        next[idx] = { ...ev, event_date: e.target.value };
                        updateDraft((p) => ({ ...p, events: next }));
                      }} />
                      <Input label="Time" type="time" value={ev.start_time || ""} onChange={(e) => {
                        const next = [...draft.events];
                        next[idx] = { ...ev, start_time: e.target.value };
                        updateDraft((p) => ({ ...p, events: next }));
                      }} />
                    </div>
                  </div>
                ))}
              </Card>

              {/* 5. PHOTO GALLERY */}
              <Card className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-serif text-2xl font-semibold text-forest">5. Photo Gallery ({draft.photos.length} photos)</h2>
                  <label className="text-xs flex items-center gap-1.5">
                    <input type="checkbox" checked={isSecVisible("gallery")} onChange={(e) => toggleSecVisible("gallery", e.target.checked)} /> Show
                  </label>
                </div>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  {[
                    ["grid", "Grid"],
                    ["collage", "Collage"],
                    ["3d", "3D Coverflow"],
                  ].map(([val, lbl]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => updateDraft((p) => ({ ...p, customisations: { ...p.customisations, gallery_layout: val } }))}
                      className={`rounded-xl border py-2 font-medium ${draft.customisations.gallery_layout === val ? "border-forest bg-forest text-ivory" : "border-gold/30 bg-white"}`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
                <label className="block cursor-pointer rounded-xl border border-dashed border-forest/40 bg-ivory-warm p-4 text-center text-xs font-medium text-forest">
                  <ImageIcon className="mx-auto mb-1 h-5 w-5" /> Add Photo (Max 20 at a time · JPG, PNG, WebP)
                  <input type="file" multiple accept="image/*" className="hidden" onChange={handlePhotoFiles} />
                </label>
                {draft.photos.length > 0 && (
                  <div className="grid grid-cols-4 gap-2">
                    {draft.photos.map((ph, i) => (
                      <div key={ph.id} className="relative group">
                        <img src={ph.url} alt="" className="h-20 w-full rounded-lg object-cover border" />
                        <button
                          type="button"
                          onClick={() => updateDraft((p) => ({ ...p, photos: p.photos.filter((_, idx) => idx !== i) }))}
                          className="absolute top-1 right-1 rounded-full bg-black/70 p-1 text-white opacity-0 group-hover:opacity-100"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              {/* 6. WEDDING RECEPTION, VENUE, COUNTDOWN & MAP */}
              <Card className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-serif text-2xl font-semibold text-forest">6. Wedding Reception & Venue</h2>
                  <label className="text-xs flex items-center gap-1.5">
                    <input type="checkbox" checked={isSecVisible("events")} onChange={(e) => toggleSecVisible("events", e.target.checked)} /> Show
                  </label>
                </div>
                <div className="grid grid-cols-3 gap-1.5 text-xs">
                  {[
                    ["wedding_reception", "Wedding Reception"],
                    ["celebration_party", "Celebration Party"],
                    ["engagement_party", "Engagement Party"],
                  ].map(([k, lbl]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => applyPreset(k as any)}
                      className={`rounded-xl border py-2 px-2 font-medium ${cs.reception_preset === k ? "border-forest bg-forest text-ivory" : "border-gold/30 bg-white"}`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
                <Input label="Section Heading" value={cs.reception_heading || "RECEPTION INFO"} onChange={(e) => updateCustomStyle({ reception_heading: e.target.value })} />
                <div className="grid grid-cols-3 gap-2">
                  <Input label="Event Date" type="date" value={draft.wedding_date || ""} onChange={(e) => updateDraft((p) => ({ ...p, wedding_date: e.target.value || null }))} />
                  <Input label="Event Time" type="time" value={cs.reception_time || "17:30"} onChange={(e) => updateCustomStyle({ reception_time: e.target.value })} />
                  <Select label="Time Format" value={draft.time_format} onChange={(e) => updateDraft((p) => ({ ...p, time_format: e.target.value }))}>
                    <option value="24h">24-hour</option>
                    <option value="12h">AM/PM</option>
                  </Select>
                </div>

                <div className="flex flex-wrap gap-4 text-xs">
                  <label className="flex items-center gap-2">
                    <input type="checkbox" checked={Boolean(cs.welcome_reception_times_enabled)} onChange={(e) => updateCustomStyle({ welcome_reception_times_enabled: e.target.checked })} />
                    Welcome & reception times
                  </label>
                  <label className="flex items-center gap-2">
                    <input type="checkbox" checked={cs.show_countdown !== false} onChange={(e) => { updateCustomStyle({ show_countdown: e.target.checked }); toggleSecVisible("countdown", e.target.checked); }} />
                    Show Countdown & Calendar Grid
                  </label>
                </div>
                {cs.welcome_reception_times_enabled && (
                  <div className="grid grid-cols-2 gap-2">
                    <Input label="Welcome Time" type="time" value={cs.welcome_time || "17:30"} onChange={(e) => updateCustomStyle({ welcome_time: e.target.value })} />
                    <Input label="Reception Time" type="time" value={cs.party_time || "18:30"} onChange={(e) => updateCustomStyle({ party_time: e.target.value })} />
                  </div>
                )}

                <Input label="Venue Heading" value={cs.venue_heading || "Wedding Reception Venue"} onChange={(e) => updateCustomStyle({ venue_heading: e.target.value })} />
                <Textarea label="Wedding Venue Address" rows={2} value={cs.venue_address || ""} onChange={(e) => updateCustomStyle({ venue_address: e.target.value })} />
                <div className="flex items-center justify-between text-xs">
                  <label className="flex items-center gap-2">
                    <input type="checkbox" checked={cs.show_map !== false} onChange={(e) => updateCustomStyle({ show_map: e.target.checked })} />
                    Show Google Map Embed
                  </label>
                  <button type="button" onClick={() => setMapEditOpen(!mapEditOpen)} className="font-semibold text-forest hover:underline">
                    {mapEditOpen ? "Hide Map Override" : "Change Map Link"}
                  </button>
                </div>
                {mapEditOpen && (
                  <div className="space-y-2 rounded-xl bg-ivory-warm p-3">
                    <Input label="Enter address, coordinates, or paste a Google Maps / Apple Maps link" value={cs.map_override || ""} onChange={(e) => updateCustomStyle({ map_override: e.target.value })} />
                    <button type="button" onClick={() => setVideoGuideOpen(true)} className="text-xs font-medium text-forest hover:underline">
                      Watch Google Maps pin video guide
                    </button>
                  </div>
                )}
              </Card>

              {/* 7. RSVP */}
              <Card className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-serif text-2xl font-semibold text-forest">7. RSVP</h2>
                  <label className="text-xs flex items-center gap-1.5">
                    <input type="checkbox" checked={isSecVisible("rsvp")} onChange={(e) => toggleSecVisible("rsvp", e.target.checked)} /> Show
                  </label>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <button type="button" onClick={() => updateCustomStyle({ rsvp_display_style: "button" })} className={`rounded-xl border py-2 font-medium ${cs.rsvp_display_style !== "inline" ? "border-forest bg-forest text-ivory" : "border-gold/30 bg-white"}`}>
                    Button (Popup Form)
                  </button>
                  <button type="button" onClick={() => updateCustomStyle({ rsvp_display_style: "inline" })} className={`rounded-xl border py-2 font-medium ${cs.rsvp_display_style === "inline" ? "border-forest bg-forest text-ivory" : "border-gold/30 bg-white"}`}>
                    Inline (Directly on Card)
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <button type="button" onClick={() => updateCustomStyle({ rsvp_limit_mode: "guest_chooses" })} className={`rounded-xl border py-2 font-medium ${cs.rsvp_limit_mode !== "set_limit" ? "border-forest bg-forest text-ivory" : "border-gold/30 bg-white"}`}>
                    Guest chooses party size
                  </button>
                  <button type="button" onClick={() => updateCustomStyle({ rsvp_limit_mode: "set_limit" })} className={`rounded-xl border py-2 font-medium ${cs.rsvp_limit_mode === "set_limit" ? "border-forest bg-forest text-ivory" : "border-gold/30 bg-white"}`}>
                    Set a limit
                  </button>
                </div>
                {cs.rsvp_limit_mode === "set_limit" && (
                  <div className="flex items-center gap-3 text-xs">
                    <span>Up to {cs.rsvp_max_people || 2} people:</span>
                    <Button size="sm" variant="outline" onClick={() => updateCustomStyle({ rsvp_max_people: Math.max(1, (cs.rsvp_max_people || 2) - 1) })}>-</Button>
                    <Button size="sm" variant="outline" onClick={() => updateCustomStyle({ rsvp_max_people: Math.min(20, (cs.rsvp_max_people || 2) + 1) })}>+</Button>
                  </div>
                )}
                <div className="space-y-2 border-t border-gold/20 pt-3">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-semibold text-forest">Additional Guest Questions</span>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        updateDraft((p) => ({
                          ...p,
                          customisations: {
                            ...p.customisations,
                            rsvp_custom_questions: [
                              ...(p.customisations.rsvp_custom_questions || []),
                              { key: `q_${Date.now()}`, label: "Do you need shuttle transport?", answer_type: "yes_no" },
                            ],
                          },
                        }))
                      }
                    >
                      <Plus className="h-3.5 w-3.5" /> Add Question
                    </Button>
                  </div>
                  {(draft.customisations.rsvp_custom_questions || []).map((q, qi) => (
                    <div key={q.key} className="rounded-xl border border-gold/25 bg-white p-2.5 space-y-2 text-xs">
                      <div className="flex gap-2">
                        <input
                          value={q.label}
                          onChange={(e) => {
                            const next = [...draft.customisations.rsvp_custom_questions];
                            next[qi] = { ...q, label: e.target.value };
                            updateDraft((p) => ({ ...p, customisations: { ...p.customisations, rsvp_custom_questions: next } }));
                          }}
                          className="flex-1 rounded-lg border border-gold/30 px-2.5 py-1.5"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateDraft((p) => ({
                              ...p,
                              customisations: {
                                ...p.customisations,
                                rsvp_custom_questions: p.customisations.rsvp_custom_questions.filter((_, i) => i !== qi),
                              },
                            }))
                          }
                          className="text-red-600 p-1"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div className="flex gap-2">
                        {(["yes_no", "text"] as const).map((atype) => (
                          <button
                            key={atype}
                            type="button"
                            onClick={() => {
                              const next = [...draft.customisations.rsvp_custom_questions];
                              next[qi] = { ...q, answer_type: atype };
                              updateDraft((p) => ({ ...p, customisations: { ...p.customisations, rsvp_custom_questions: next } }));
                            }}
                            className={`rounded px-2.5 py-1 ${q.answer_type !== "text" && atype === "yes_no" ? "bg-forest text-ivory" : q.answer_type === "text" && atype === "text" ? "bg-forest text-ivory" : "bg-ivory-warm"}`}
                          >
                            {atype === "yes_no" ? "Yes / No" : "Text answer"}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </Card>

              {/* 8. DRESS CODE */}
              <Card className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-serif text-2xl font-semibold text-forest flex items-center gap-2"><Palette className="h-5 w-5" /> 8. Dress Code</h2>
                  <label className="text-xs flex items-center gap-1.5">
                    <input type="checkbox" checked={isSecVisible("dress_code")} onChange={(e) => toggleSecVisible("dress_code", e.target.checked)} /> Show
                  </label>
                </div>
                {isSecVisible("dress_code") && (
                  <>
                    <Input label="Heading" value={cs.dress_code_heading || "DRESS CODE"} onChange={(e) => updateCustomStyle({ dress_code_heading: e.target.value })} />
                    <Textarea label="Description" rows={2} value={cs.dress_code_description || "Party Attire"} onChange={(e) => updateCustomStyle({ dress_code_description: e.target.value })} />
                    <div className="space-y-2">
                      <span className="text-xs font-semibold text-charcoal/70">Suggested Palette Colors:</span>
                      <div className="flex flex-wrap gap-2 items-center">
                        {dressColors.map((hex, i) => (
                          <button key={`${hex}-${i}`} type="button" title="Remove color" onClick={() => updateCustomStyle({ dress_code_colors: dressColors.filter((_, idx) => idx !== i) })} className="h-7 w-7 rounded-full border border-charcoal/30" style={{ backgroundColor: hex }} />
                        ))}
                        {DRESS_CODE_SUGGESTIONS.map((s) => (
                          <button key={s.label} type="button" onClick={() => updateCustomStyle({ dress_code_colors: [...dressColors, s.hex] })} className="rounded-full border border-gold/30 px-2.5 py-1 text-[11px] hover:bg-ivory-warm">
                            + {s.label}
                          </button>
                        ))}
                        <input type="color" value={customDressHex} onChange={(e) => setCustomDressHex(e.target.value)} className="h-7 w-7 cursor-pointer" />
                        <Button size="sm" variant="outline" onClick={() => updateCustomStyle({ dress_code_colors: [...dressColors, customDressHex] })}>Add Hex</Button>
                      </div>
                    </div>
                  </>
                )}
              </Card>

              {/* 9. WEDDING DAY SCHEDULE */}
              <Card className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-serif text-2xl font-semibold text-forest">9. Wedding Day Schedule</h2>
                  <label className="text-xs flex items-center gap-1.5">
                    <input type="checkbox" checked={isSecVisible("schedule")} onChange={(e) => toggleSecVisible("schedule", e.target.checked)} /> Show
                  </label>
                </div>
                {isSecVisible("schedule") && (
                  <div className="space-y-2.5">
                    <Input label="Section Title" value={cs.schedule_heading || "WEDDING DAY SCHEDULE"} onChange={(e) => updateCustomStyle({ schedule_heading: e.target.value })} />
                    {scheduleItems.map((item, idx) => (
                      <div key={item.id} className="flex items-center gap-2 rounded-xl border border-gold/25 bg-white p-2 text-xs">
                        <input type="time" value={item.time} onChange={(e) => {
                          const next = [...scheduleItems];
                          next[idx] = { ...item, time: e.target.value };
                          updateCustomStyle({ schedule_items: next });
                        }} className="rounded border border-gold/30 px-2 py-1" />
                        <input value={item.event} onChange={(e) => {
                          const next = [...scheduleItems];
                          next[idx] = { ...item, event: e.target.value };
                          updateCustomStyle({ schedule_items: next });
                        }} className="flex-1 rounded border border-gold/30 px-2 py-1" />
                        <button type="button" onClick={() => {
                          if (idx === 0) return;
                          const next = [...scheduleItems];
                          [next[idx], next[idx - 1]] = [next[idx - 1], next[idx]];
                          updateCustomStyle({ schedule_items: next });
                        }}><ArrowUp className="h-3.5 w-3.5" /></button>
                        <button type="button" onClick={() => {
                          if (idx === scheduleItems.length - 1) return;
                          const next = [...scheduleItems];
                          [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
                          updateCustomStyle({ schedule_items: next });
                        }}><ArrowDown className="h-3.5 w-3.5" /></button>
                        <button type="button" onClick={() => updateCustomStyle({ schedule_items: scheduleItems.filter((_, i) => i !== idx) })} className="text-red-600"><Trash2 className="h-3.5 w-3.5" /></button>
                      </div>
                    ))}
                    <Button size="sm" variant="outline" onClick={() => updateCustomStyle({ schedule_items: [...scheduleItems, { id: `sch-${Date.now()}`, time: "22:00", event: "After Party" }] })}>
                      <Plus className="h-3.5 w-3.5" /> Add entry
                    </Button>
                  </div>
                )}
              </Card>

              {/* 10. GUESTBOOK & 11. GIFT BOX (15 METHODS) */}
              <Card className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-serif text-2xl font-semibold text-forest">10. Guestbook & 11. Gift Box</h2>
                  <label className="text-xs flex items-center gap-1.5">
                    <input type="checkbox" checked={draft.customisations.gift_enabled} onChange={(e) => updateDraft((p) => ({ ...p, customisations: { ...p.customisations, gift_enabled: e.target.checked } }))} /> Show Gift Box
                  </label>
                </div>
                {!draft.id.startsWith("local-") && (
                  <Link to={`/dashboard/invitations/${draft.id}/guests`} className="inline-block text-xs font-semibold text-forest hover:underline">
                    Manage Guest Wishes & Personalized Links →
                  </Link>
                )}
                {draft.customisations.gift_enabled && (
                  <div className="space-y-3 border-t border-gold/20 pt-3">
                    <Input label="Gift Box Title" value={cs.gift_box_title || "Gift Box"} onChange={(e) => updateCustomStyle({ gift_box_title: e.target.value })} />
                    <Select
                      label="Display Mode"
                      value={cs.gift_display_mode || "gift_box"}
                      onChange={(e) => updateCustomStyle({ gift_display_mode: e.target.value })}
                    >
                      <option value="gift_box">Gift Box (Tap to open)</option>
                      <option value="envelope">Envelope Style</option>
                      <option value="direct_qr">Show QR Codes Directly</option>
                    </Select>
                    <div className="space-y-2">
                      {giftMethods.map((gm) => (
                        <div key={gm.id} className="flex items-center justify-between rounded-xl border border-gold/25 bg-white px-3 py-2 text-xs">
                          <div>
                            <strong className="text-forest">{gm.title_label}</strong>
                            <div className="text-charcoal/65">{gm.method} · {gm.handle_or_account}</div>
                          </div>
                          <button type="button" onClick={() => updateCustomStyle({ gift_methods: giftMethods.filter((x) => x.id !== gm.id) })} className="text-red-600"><Trash2 className="h-3.5 w-3.5" /></button>
                        </div>
                      ))}
                    </div>
                    <Button size="sm" variant="outline" onClick={() => setGiftModalOpen(true)}>
                      <Plus className="h-3.5 w-3.5" /> Add gift method (15 global & UPI options)
                    </Button>
                  </div>
                )}
              </Card>

              {/* 12. THANK YOU, 13. MUSIC, 14. ENVELOPE, 15. SOCIAL SHARE PREVIEW */}
              <Card className="space-y-4">
                <h2 className="font-serif text-2xl font-semibold text-forest">12-15. Thank You, Music, Envelope & Social Preview</h2>
                <Textarea label="Thank You Note" rows={2} value={cs.thank_you_message || ""} onChange={(e) => updateCustomStyle({ thank_you_message: e.target.value })} />

                <div className="rounded-xl border border-gold/25 bg-ivory-warm p-3 flex items-center justify-between">
                  <div className="flex items-center gap-2.5 text-xs">
                    <Music className="h-4 w-4 text-forest" />
                    <div>
                      <div className="font-semibold text-forest">{draft.music.track_title || "No music selected"}</div>
                      <div className="text-charcoal/65">{draft.music.artist_name || "Choose from 58 curated tracks"}</div>
                    </div>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => setMusicModalOpen(true)}>
                    {draft.music.track_title ? "Change Music" : "Select Music"}
                  </Button>
                </div>

                <Input label="Envelope Greeting (e.g. Cordially Invites)" value={cs.envelope_greeting || "Cordially Invites"} onChange={(e) => updateCustomStyle({ envelope_greeting: e.target.value })} />

                <div>
                  <span className="block text-xs font-semibold uppercase tracking-wider text-charcoal/70 mb-1.5">Social Share Preview (Open Graph)</span>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <button type="button" onClick={() => updateCustomStyle({ share_preview_mode: "envelope" })} className={`rounded-xl border py-2 ${cs.share_preview_mode !== "photo" ? "border-forest bg-forest text-ivory" : "border-gold/30 bg-white"}`}>
                      Envelope Preview
                    </button>
                    <button type="button" onClick={() => updateCustomStyle({ share_preview_mode: "photo" })} className={`rounded-xl border py-2 ${cs.share_preview_mode === "photo" ? "border-forest bg-forest text-ivory" : "border-gold/30 bg-white"}`}>
                      Your Photo
                    </button>
                  </div>
                </div>
              </Card>

              {/* Version History for Cloud Invitations */}
              {!draft.id.startsWith("local-") && (versionsRes?.data?.length || 0) > 0 && (
                <Card className="space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-forest">
                    <History className="h-3.5 w-3.5" /> Version History
                  </div>
                  {versionsRes!.data.slice(0, 4).map((v: any) => (
                    <div key={v.id} className="flex justify-between text-xs border-b border-gold/15 py-1.5">
                      <span>v{v.version_number} — {v.change_summary}</span>
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await apiRequest<InvitationData>(`/invitations/${draft.id}/versions/${v.id}/rollback`, { method: "POST" });
                          setDraft(res.data);
                          pushToast(`Restored v${v.version_number}`, "success");
                        }}
                        className="font-semibold text-forest hover:underline"
                      >
                        Restore
                      </button>
                    </div>
                  ))}
                </Card>
              )}
            </div>

            {/* RIGHT: STICKY REAL-TIME INVITATION PREVIEW */}
            <div className="hidden lg:block lg:col-span-6">
              <div className="sticky top-[140px] space-y-3">
                <div className="flex items-center justify-between rounded-2xl border border-gold/25 bg-white px-4 py-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-forest">Live Card Preview</span>
                  <div className="flex gap-1">
                    <Button size="sm" variant={device === "mobile" ? "primary" : "ghost"} onClick={() => setDevice("mobile")}><Smartphone className="h-3.5 w-3.5" /></Button>
                    <Button size="sm" variant={device === "tablet" ? "primary" : "ghost"} onClick={() => setDevice("tablet")}><Tablet className="h-3.5 w-3.5" /></Button>
                    <Button size="sm" variant="ghost" onClick={() => setFullscreenPreview(true)}><Maximize2 className="h-3.5 w-3.5" /></Button>
                  </div>
                </div>
                <div className="flex justify-center rounded-3xl border border-gold/25 bg-ivory-warm p-3 max-h-[78vh] overflow-y-auto">
                  <div className={`w-full ${device === "mobile" ? "max-w-[395px]" : "max-w-full"}`}>
                    <ConfigurableInvitationView invitation={draft} />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Onboarding 4-Step Tour */}
      {tourStep > 0 && (
        <OnboardingTourCard
          step={tourStep}
          onBack={() => setTourStep((s) => Math.max(1, s - 1))}
          onNext={() => setTourStep((s) => s + 1)}
          onClose={() => { setTourStep(0); dismissTour(); }}
        />
      )}

      {/* Modals */}
      <Modal open={fullscreenPreview} onClose={() => setFullscreenPreview(false)} title="Full-Screen Preview" size="xl">
        <ConfigurableInvitationView invitation={draft} />
      </Modal>

      <TemplateSwitcherModal open={switcherOpen} onClose={() => setSwitcherOpen(false)} onSelect={handleSwitchTemplate} />

      <CardLanguagesModal
        open={langModalOpen}
        onClose={() => setLangModalOpen(false)}
        languages={cs.card_languages || [draft.invitation_language || "en"]}
        primaryLang={draft.invitation_language}
        onChange={(langs, primary) => {
          updateDraft((p) => ({
            ...p,
            invitation_language: primary,
            customisations: {
              ...p.customisations,
              custom_styles: { ...(p.customisations.custom_styles || {}), card_languages: langs },
            },
          }));
        }}
      />

      <InvitationMembersModal
        open={membersModalOpen}
        onClose={() => setMembersModalOpen(false)}
        invitationId={draft.id}
        isCloudSaved={!draft.id.startsWith("local-") && Boolean(accessToken)}
        onRequireLogin={() => { setAuthModalMode("login"); setAuthModalOpen(true); }}
      />

      <MusicPickerModal
        open={musicModalOpen}
        onClose={() => setMusicModalOpen(false)}
        currentMusic={draft.music}
        onConfirm={(music) => updateDraft((p) => ({ ...p, music }))}
      />

      <GiftMethodModal
        open={giftModalOpen}
        onClose={() => setGiftModalOpen(false)}
        onAdd={(item) => updateCustomStyle({ gift_methods: [...giftMethods, item] })}
      />

      <ReviewDetailsModal
        open={reviewModalOpen}
        onClose={() => setReviewModalOpen(false)}
        draft={draft}
        isGuestDeviceOnly={!accessToken || draft.id.startsWith("local-")}
        onPublishAnyway={handlePublishFlow}
      />

      <PublishedShareModal
        open={shareModalOpen}
        onClose={() => setShareModalOpen(false)}
        invitation={draft}
        onCustomizeSlug={async (newSlug) => {
          const res = await apiRequest<InvitationData>(`/invitations/${draft.id}`, {
            method: "PUT",
            body: JSON.stringify({ slug: newSlug }),
          });
          setDraft(res.data);
          pushToast("Custom link updated!", "success");
        }}
        onOpenPayment={() => setCheckoutModalOpen(true)}
        onNavigateGuests={() => navigate(`/dashboard/invitations/${draft.id}/guests`)}
      />

      <ContextualAuthModal
        open={authModalOpen}
        onClose={() => { setAuthModalOpen(false); setPendingPublishAfterLogin(false); }}
        contextMode={authModalMode}
        onAuthenticated={async (migratedId) => {
          const targetId = migratedId || (!draft.id.startsWith("local-") ? draft.id : null);
          if (targetId) {
            navigate(`/builder/${targetId}`, { replace: true });
            if (pendingPublishAfterLogin) {
              setPendingPublishAfterLogin(false);
              await executePublishOrTrial(targetId);
            }
          }
        }}
      />

      <Modal open={checkoutModalOpen} onClose={() => setCheckoutModalOpen(false)} title="Unlock Forever Access, Unlimited Guests & Exports" size="md">
        <div className="space-y-4">
          <div className="rounded-xl bg-sage-soft/40 p-3 text-xs text-forest space-y-1">
            <div>✓ Invitation valid forever · No monthly maintenance fees</div>
            <div>✓ Invite unlimited guests · PNG image & MP4 video downloads</div>
            <div>✓ Unlimited edits and free template switching after paying</div>
          </div>
          <Select label="Select Plan" value={selectedPlanId} onChange={(e) => setSelectedPlanId(e.target.value)}>
            {(plansRes?.data || []).filter((p) => p.amount_minor > 0).map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} — {formatMoneyMinor(p.amount_minor, p.currency, currency)} ({p.guest_limit} guests)
              </option>
            ))}
          </Select>
          <Input label="Have a discount code?" placeholder="PRANAYA10 or KERALA500" value={couponCode} onChange={(e) => setCouponCode(e.target.value.toUpperCase())} />
          <div className="flex flex-wrap gap-2">
            <Button className="flex-1" onClick={handleCheckout}>
              <CreditCard className="h-4 w-4" /> Pay via Razorpay (UPI / Card)
            </Button>
            {!draft.id.startsWith("local-") && (
              <Button variant="outline" onClick={() => apiDownload(`/invitations/${draft.id}/download-pdf`, `${draft.slug}.pdf`)}>
                <Download className="h-4 w-4" /> PDF
              </Button>
            )}
          </div>
        </div>
      </Modal>

      <Modal open={videoGuideOpen} onClose={() => setVideoGuideOpen(false)} title="How to Find & Paste Google Maps Link" size="md">
        <ol className="list-decimal list-inside space-y-2 text-sm text-charcoal/80">
          <li>Open Google Maps and search for your wedding ceremony or reception venue.</li>
          <li>Click <strong>Share</strong> and select <strong>Copy Link</strong>.</li>
          <li>Paste that URL into the Map Address field—guests will get 1-tap turn-by-turn directions.</li>
        </ol>
      </Modal>
    </div>
  );
};
