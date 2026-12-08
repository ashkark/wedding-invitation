import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Smartphone,
  Tablet,
  Monitor,
  Maximize2,
  Save,
  Globe,
  Download,
  QrCode,
  ArrowUp,
  ArrowDown,
  Trash2,
  Plus,
  History,
  CreditCard,
  RefreshCw,
} from "lucide-react";
import { apiDownload, apiRequest } from "@/services/apiClient";
import { InvitationData, InvitationEventItem, TemplateItem } from "@/types/api";
import { useUiStore } from "@/stores/uiStore";
import { LANGUAGE_OPTIONS, formatMoneyMinor } from "@/utils/i18n";
import { ConfigurableInvitationView } from "@/components/invitation/ConfigurableInvitationView";
import { Badge, Button, Card, Input, Modal, Select, Textarea } from "@/components/ui/DesignSystem";

const STEPS_12 = [
  { id: "basics", label: "1-3. Culture & Template" },
  { id: "couple", label: "4. Couple" },
  { id: "family", label: "5. Family" },
  { id: "events", label: "6-7. Events & Maps" },
  { id: "photos", label: "8. Photos" },
  { id: "music", label: "9. Music" },
  { id: "design", label: "10. Style & Gift" },
  { id: "publish", label: "11-12. Publish & Pay" },
];

export const InvitationBuilderPage: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { pushToast, currency } = useUiStore();

  const [activeTab, setActiveTab] = useState("couple");
  const [device, setDevice] = useState<"mobile" | "tablet" | "desktop">("mobile");
  const [mobileShowPreview, setMobileShowPreview] = useState(false);
  const [fullscreenPreview, setFullscreenPreview] = useState(false);
  const [switchModalOpen, setSwitchModalOpen] = useState(false);
  const [checkoutModalOpen, setCheckoutModalOpen] = useState(false);
  const [couponCode, setCouponCode] = useState("");
  const [selectedPlanId, setSelectedPlanId] = useState("");
  const [draft, setDraft] = useState<InvitationData | null>(null);

  const { data: invRes, isLoading } = useQuery({
    queryKey: ["invitation-detail", id],
    queryFn: () => apiRequest<InvitationData>(`/invitations/${id}`),
  });

  const { data: musicLib } = useQuery({
    queryKey: ["music-library"],
    queryFn: () => apiRequest<any[]>("/invitations/music-library"),
  });

  const { data: versionsRes } = useQuery({
    queryKey: ["invitation-versions", id],
    queryFn: () => apiRequest<any[]>(`/invitations/${id}/versions`),
  });

  const { data: plansRes } = useQuery({
    queryKey: ["pricing-plans"],
    queryFn: () => apiRequest<any[]>("/payments/plans", { skipAuth: true }),
  });

  const { data: allTemplatesRes } = useQuery({
    queryKey: ["templates-switch-list"],
    enabled: switchModalOpen,
    queryFn: () => apiRequest<TemplateItem[]>("/templates?page=1&page_size=40"),
  });

  useEffect(() => {
    if (invRes?.data) {
      setDraft(invRes.data);
    }
  }, [invRes]);

  useEffect(() => {
    if (plansRes?.data?.length && !selectedPlanId) {
      const std = plansRes.data.find((p) => p.code === "standard_invite") || plansRes.data[1] || plansRes.data[0];
      if (std) setSelectedPlanId(std.id);
    }
  }, [plansRes, selectedPlanId]);

  const saveMutation = useMutation({
    mutationFn: (saveVersion: boolean) => {
      if (!draft) throw new Error("No draft loaded");
      return apiRequest<InvitationData>(`/invitations/${id}`, {
        method: "PUT",
        body: JSON.stringify({
          title: draft.title,
          slug: draft.slug,
          wedding_category: draft.wedding_category,
          religion_style: draft.religion_style,
          invitation_language: draft.invitation_language,
          time_format: draft.time_format,
          wedding_date: draft.wedding_date,
          couple_details: draft.couple_details,
          family_details: draft.family_details,
          music: draft.music,
          customisations: draft.customisations,
          sections: draft.sections,
          events: draft.events,
          save_version: saveVersion,
          change_summary: saveVersion ? "Manual builder snapshot" : undefined,
        }),
      });
    },
    onSuccess: (res) => {
      setDraft(res.data);
      qc.invalidateQueries({ queryKey: ["invitation-versions", id] });
      pushToast("Invitation saved.", "success");
    },
    onError: (err: any) => pushToast(err.message || "Failed to save", "error"),
  });

  const switchTplMutation = useMutation({
    mutationFn: (templateId: string) =>
      apiRequest<InvitationData>(`/invitations/${id}/switch-template`, {
        method: "POST",
        body: JSON.stringify({ template_id: templateId }),
      }),
    onSuccess: (res) => {
      setDraft(res.data);
      setSwitchModalOpen(false);
      pushToast("Template switched while keeping all wedding content!", "success");
    },
  });

  const publishMutation = useMutation({
    mutationFn: () => apiRequest<InvitationData>(`/invitations/${id}/publish`, { method: "POST" }),
    onSuccess: (res) => {
      setDraft(res.data);
      pushToast("Your invitation is live!", "success");
    },
    onError: (err: any) => {
      if (err.status === 402) {
        setCheckoutModalOpen(true);
      } else {
        pushToast(err.message || "Publish failed", "error");
      }
    },
  });

  const rollbackMutation = useMutation({
    mutationFn: (versionId: string) =>
      apiRequest<InvitationData>(`/invitations/${id}/versions/${versionId}/rollback`, { method: "POST" }),
    onSuccess: (res) => {
      setDraft(res.data);
      pushToast("Version restored!", "success");
    },
  });

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    fd.append("caption", file.name.replace(/\.[^.]+$/, ""));
    try {
      const res = await apiRequest<any>(`/invitations/${id}/photos`, { method: "POST", body: fd });
      setDraft((prev) => (prev ? { ...prev, photos: [...prev.photos, res.data] } : prev));
      pushToast("Photo uploaded securely.", "success");
    } catch (err: any) {
      pushToast(err.message || "Upload failed", "error");
    }
  };

  const handleGiftQrUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    try {
      const res = await apiRequest<any>(`/invitations/${id}/gift-qr`, { method: "POST", body: fd });
      setDraft((prev) =>
        prev
          ? {
              ...prev,
              customisations: {
                ...prev.customisations,
                gift_enabled: true,
                gift_qr_url: res.data.gift_qr_url,
              },
            }
          : prev
      );
      pushToast("Gift UPI QR uploaded.", "success");
    } catch (err: any) {
      pushToast(err.message || "QR upload failed", "error");
    }
  };

  const handleCheckout = async () => {
    try {
      const orderRes = await apiRequest<any>("/payments/create-order", {
        method: "POST",
        body: JSON.stringify({
          entity_type: "invitation",
          entity_id: id,
          plan_id: selectedPlanId || null,
          coupon_code: couponCode || null,
        }),
      });
      const ord = orderRes.data;
      if (ord.status === "paid" || ord.total_minor === 0) {
        pushToast("Plan activated!", "success");
        setCheckoutModalOpen(false);
        qc.invalidateQueries({ queryKey: ["invitation-detail", id] });
        return;
      }
      if ((window as any).Razorpay && ord.razorpay_key_id) {
        const rzp = new (window as any).Razorpay({
          key: ord.razorpay_key_id,
          amount: ord.total_minor,
          currency: ord.currency,
          name: "Pranaya Studio",
          description: draft?.title || "Digital Wedding Invitation",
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
            pushToast("Payment verified! Publishing unlocked.", "success");
            setCheckoutModalOpen(false);
            qc.invalidateQueries({ queryKey: ["invitation-detail", id] });
          },
        });
        rzp.open();
      } else {
        pushToast(`Order ${ord.order_reference} created. Configure RAZORPAY_KEY_ID for live modal.`, "info");
      }
    } catch (err: any) {
      pushToast(err.message || "Checkout error", "error");
    }
  };

  if (isLoading || !draft) return <div className="p-12 text-center text-charcoal/70">Loading Live Studio Builder...</div>;

  const moveEvent = (idx: number, dir: -1 | 1) => {
    const next = [...draft.events];
    const target = idx + dir;
    if (target < 0 || target >= next.length) return;
    [next[idx], next[target]] = [next[target], next[idx]];
    setDraft({ ...draft, events: next.map((e, i) => ({ ...e, sort_order: i })) });
  };

  const addEvent = () => {
    const newEv: InvitationEventItem = {
      event_type: "ceremony",
      event_name: "Wedding Ceremony",
      event_date: draft.wedding_date || "",
      start_time: "10:00 AM",
      end_time: "01:00 PM",
      venue_name: "",
      address: "",
      google_maps_url: "",
      description: "",
      dress_code: "Traditional Attire",
      rsvp_enabled: true,
      sort_order: draft.events.length,
    };
    setDraft({ ...draft, events: [...draft.events, newEv] });
  };

  const previewWidth = device === "mobile" ? "max-w-[390px]" : device === "tablet" ? "max-w-[700px]" : "max-w-full";

  return (
    <div className="min-h-screen bg-ivory">
      {/* Top Studio Bar */}
      <div className="sticky top-[68px] z-30 border-b border-gold/25 bg-ivory-paper/95 px-4 py-3 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h1 className="font-serif text-2xl font-semibold text-forest truncate max-w-xs">{draft.title}</h1>
            <Badge variant={draft.status === "published" ? "forest" : "gold"}>{draft.status}</Badge>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" className="lg:hidden" onClick={() => setMobileShowPreview(!mobileShowPreview)}>
              {mobileShowPreview ? "Back to Editor" : "Live Preview"}
            </Button>
            <Button variant="outline" size="sm" onClick={() => setSwitchModalOpen(true)}>
              <RefreshCw className="h-3.5 w-3.5" /> Switch Template
            </Button>
            <Button variant="outline" size="sm" loading={saveMutation.isPending} onClick={() => saveMutation.mutate(true)}>
              <Save className="h-3.5 w-3.5" /> Save Draft
            </Button>
            <Button size="sm" loading={publishMutation.isPending} onClick={() => publishMutation.mutate()}>
              <Globe className="h-3.5 w-3.5" /> {draft.status === "published" ? "Republish" : "Publish"}
            </Button>
          </div>
        </div>

        {/* 12-Step Guided Tabs */}
        <div className="mx-auto mt-3 flex max-w-7xl gap-1.5 overflow-x-auto pb-1">
          {STEPS_12.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setActiveTab(s.id)}
              className={`shrink-0 rounded-full px-3.5 py-1 text-xs font-medium transition-colors ${
                activeTab === s.id ? "bg-forest text-ivory" : "bg-white border border-gold/25 text-charcoal/80 hover:border-forest"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Two-Column Desktop Editor + Live Preview */}
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 lg:grid-cols-12">
        {/* LEFT COLUMN: Controls */}
        <div className={`lg:col-span-5 space-y-5 ${mobileShowPreview ? "hidden lg:block" : ""}`}>
          {activeTab === "basics" && (
            <Card className="space-y-4">
              <h2 className="font-serif text-2xl font-semibold text-forest">Category, Culture & Template</h2>
              <Input label="Invitation Title" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
              <div className="grid grid-cols-2 gap-3">
                <Select label="Wedding Category" value={draft.wedding_category} onChange={(e) => setDraft({ ...draft, wedding_category: e.target.value })}>
                  <option value="indian_traditional">Indian Traditional</option>
                  <option value="kerala_traditional">Kerala Traditional</option>
                  <option value="south_indian">South Indian</option>
                  <option value="north_indian">North Indian</option>
                  <option value="western">Western</option>
                  <option value="destination">Destination</option>
                </Select>
                <Select label="Religion / Tradition" value={draft.religion_style} onChange={(e) => setDraft({ ...draft, religion_style: e.target.value })}>
                  <option value="hindu">Hindu</option>
                  <option value="muslim">Muslim</option>
                  <option value="christian">Christian</option>
                  <option value="sikh">Sikh</option>
                  <option value="buddhist">Buddhist</option>
                  <option value="jain">Jain</option>
                  <option value="interfaith">Interfaith</option>
                  <option value="secular">Secular</option>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Select label="Invitation Language" value={draft.invitation_language} onChange={(e) => setDraft({ ...draft, invitation_language: e.target.value })}>
                  {LANGUAGE_OPTIONS.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
                </Select>
                <Select label="Time Format" value={draft.time_format} onChange={(e) => setDraft({ ...draft, time_format: e.target.value })}>
                  <option value="12h">12-Hour (AM/PM)</option>
                  <option value="24h">24-Hour</option>
                </Select>
              </div>
              <Button variant="outline" size="sm" onClick={() => setSwitchModalOpen(true)}>
                Current Template: {draft.template?.name} (Click to Switch)
              </Button>
            </Card>
          )}

          {activeTab === "couple" && (
            <Card className="space-y-4">
              <h2 className="font-serif text-2xl font-semibold text-forest">Couple Details</h2>
              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Bride's Full Name"
                  value={draft.couple_details.bride_full_name}
                  onChange={(e) => setDraft({ ...draft, couple_details: { ...draft.couple_details, bride_full_name: e.target.value } })}
                />
                <Input
                  label="Groom's Full Name"
                  value={draft.couple_details.groom_full_name}
                  onChange={(e) => setDraft({ ...draft, couple_details: { ...draft.couple_details, groom_full_name: e.target.value } })}
                />
                <Input
                  label="Bride Display Name"
                  value={draft.couple_details.bride_display_name}
                  onChange={(e) => setDraft({ ...draft, couple_details: { ...draft.couple_details, bride_display_name: e.target.value } })}
                />
                <Input
                  label="Groom Display Name"
                  value={draft.couple_details.groom_display_name}
                  onChange={(e) => setDraft({ ...draft, couple_details: { ...draft.couple_details, groom_display_name: e.target.value } })}
                />
              </div>
              <Input
                label="Wedding Date"
                type="date"
                value={draft.wedding_date || ""}
                onChange={(e) => setDraft({ ...draft, wedding_date: e.target.value || null })}
              />
              <Textarea
                label="Invitation Wording"
                rows={2}
                value={draft.couple_details.invitation_wording || ""}
                onChange={(e) => setDraft({ ...draft, couple_details: { ...draft.couple_details, invitation_wording: e.target.value } })}
              />
              <Textarea
                label="Love Story"
                rows={3}
                value={draft.couple_details.love_story || ""}
                onChange={(e) => setDraft({ ...draft, couple_details: { ...draft.couple_details, love_story: e.target.value } })}
              />
            </Card>
          )}

          {activeTab === "family" && (
            <Card className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-2xl font-semibold text-forest">Family Information</h2>
                <label className="flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={draft.family_details.show_family_section}
                    onChange={(e) => setDraft({ ...draft, family_details: { ...draft.family_details, show_family_section: e.target.checked } })}
                  />
                  Show Family Names
                </label>
              </div>
              <Input
                label="Cultural Blessing Header"
                placeholder="e.g. With the blessings of our elders"
                value={draft.family_details.cultural_blessing_header || ""}
                onChange={(e) => setDraft({ ...draft, family_details: { ...draft.family_details, cultural_blessing_header: e.target.value } })}
              />
              <div className="grid grid-cols-2 gap-3">
                <Input label="Bride's Mother" value={draft.family_details.bride_mother_name || ""} onChange={(e) => setDraft({ ...draft, family_details: { ...draft.family_details, bride_mother_name: e.target.value } })} />
                <Input label="Bride's Father" value={draft.family_details.bride_father_name || ""} onChange={(e) => setDraft({ ...draft, family_details: { ...draft.family_details, bride_father_name: e.target.value } })} />
                <Input label="Groom's Mother" value={draft.family_details.groom_mother_name || ""} onChange={(e) => setDraft({ ...draft, family_details: { ...draft.family_details, groom_mother_name: e.target.value } })} />
                <Input label="Groom's Father" value={draft.family_details.groom_father_name || ""} onChange={(e) => setDraft({ ...draft, family_details: { ...draft.family_details, groom_father_name: e.target.value } })} />
              </div>
            </Card>
          )}

          {activeTab === "events" && (
            <Card className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-2xl font-semibold text-forest">Wedding Functions & Maps</h2>
                <Button size="sm" onClick={addEvent}><Plus className="h-3.5 w-3.5" /> Add Function</Button>
              </div>
              {draft.events.map((ev, idx) => (
                <div key={idx} className="rounded-xl border border-gold/30 p-3.5 space-y-2.5 bg-white">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-forest">Event #{idx + 1}</span>
                    <div className="flex gap-1">
                      <button type="button" onClick={() => moveEvent(idx, -1)} className="p-1 hover:bg-ivory-warm rounded"><ArrowUp className="h-3.5 w-3.5" /></button>
                      <button type="button" onClick={() => moveEvent(idx, 1)} className="p-1 hover:bg-ivory-warm rounded"><ArrowDown className="h-3.5 w-3.5" /></button>
                      <button
                        type="button"
                        onClick={() => setDraft({ ...draft, events: draft.events.filter((_, i) => i !== idx) })}
                        className="p-1 text-red-600 hover:bg-red-50 rounded"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <Input label="Event Name" value={ev.event_name} onChange={(e) => {
                      const next = [...draft.events];
                      next[idx] = { ...ev, event_name: e.target.value };
                      setDraft({ ...draft, events: next });
                    }} />
                    <Input label="Date" type="date" value={ev.event_date || ""} onChange={(e) => {
                      const next = [...draft.events];
                      next[idx] = { ...ev, event_date: e.target.value };
                      setDraft({ ...draft, events: next });
                    }} />
                    <Input label="Start Time" value={ev.start_time || ""} onChange={(e) => {
                      const next = [...draft.events];
                      next[idx] = { ...ev, start_time: e.target.value };
                      setDraft({ ...draft, events: next });
                    }} />
                    <Input label="Venue Name" value={ev.venue_name || ""} onChange={(e) => {
                      const next = [...draft.events];
                      next[idx] = { ...ev, venue_name: e.target.value };
                      setDraft({ ...draft, events: next });
                    }} />
                  </div>
                  <Input label="Venue Address" value={ev.address || ""} onChange={(e) => {
                    const next = [...draft.events];
                    next[idx] = { ...ev, address: e.target.value };
                    setDraft({ ...draft, events: next });
                  }} />
                  <Input label="Google Maps URL" placeholder="https://maps.google.com/?q=..." value={ev.google_maps_url || ""} onChange={(e) => {
                    const next = [...draft.events];
                    next[idx] = { ...ev, google_maps_url: e.target.value };
                    setDraft({ ...draft, events: next });
                  }} />
                </div>
              ))}
            </Card>
          )}

          {activeTab === "photos" && (
            <Card className="space-y-4">
              <h2 className="font-serif text-2xl font-semibold text-forest">Photo Gallery</h2>
              <Select
                label="Gallery Layout"
                value={draft.customisations.gallery_layout}
                onChange={(e) => setDraft({ ...draft, customisations: { ...draft.customisations, gallery_layout: e.target.value } })}
              >
                <option value="masonry">Editorial Masonry</option>
                <option value="grid">Balanced Grid</option>
                <option value="carousel">Interactive Carousel</option>
                <option value="slideshow">Slideshow</option>
              </Select>
              <label className="block rounded-xl border border-dashed border-forest/40 bg-ivory p-5 text-center cursor-pointer hover:bg-ivory-warm">
                <span className="text-sm font-medium text-forest">Upload Wedding Photograph (PNG / JPG / WebP)</span>
                <input type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} />
              </label>
              <div className="grid grid-cols-3 gap-2">
                {draft.photos.map((ph) => (
                  <img key={ph.id} src={ph.url} alt={ph.caption || "Uploaded"} className="h-24 w-full rounded-lg object-cover border" />
                ))}
              </div>
            </Card>
          )}

          {activeTab === "music" && (
            <Card className="space-y-4">
              <h2 className="font-serif text-2xl font-semibold text-forest">Background Music</h2>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={draft.music.is_enabled}
                  onChange={(e) => setDraft({ ...draft, music: { ...draft.music, is_enabled: e.target.checked } })}
                />
                Enable Background Music Toggle for Guests
              </label>
              <div className="space-y-2">
                {(musicLib?.data || []).map((tr: any) => (
                  <button
                    key={tr.id}
                    type="button"
                    onClick={() => setDraft({
                      ...draft,
                      music: { ...draft.music, source_type: "library", library_track_id: tr.id, track_title: tr.title, artist_name: tr.artist },
                    })}
                    className={`w-full text-left rounded-xl border p-3 transition-colors ${
                      draft.music.library_track_id === tr.id ? "border-forest bg-forest/5" : "border-gold/25 bg-white"
                    }`}
                  >
                    <div className="text-sm font-semibold text-forest">{tr.title}</div>
                    <div className="text-xs text-charcoal/70">{tr.artist} · {tr.mood}</div>
                  </button>
                ))}
              </div>
            </Card>
          )}

          {activeTab === "design" && (
            <Card className="space-y-4">
              <h2 className="font-serif text-2xl font-semibold text-forest">Style, Section Visibility & Gift Box</h2>
              <div className="grid grid-cols-2 gap-3">
                <Input label="Primary Hex" type="color" value={draft.customisations.primary_color || "#173F35"} onChange={(e) => setDraft({ ...draft, customisations: { ...draft.customisations, primary_color: e.target.value } })} />
                <Input label="Accent Gold Hex" type="color" value={draft.customisations.accent_color || "#C6A66B"} onChange={(e) => setDraft({ ...draft, customisations: { ...draft.customisations, accent_color: e.target.value } })} />
                <Select label="Font Scale" value={draft.customisations.font_scale} onChange={(e) => setDraft({ ...draft, customisations: { ...draft.customisations, font_scale: e.target.value } })}>
                  <option value="sm">Compact</option>
                  <option value="md">Editorial Standard</option>
                  <option value="lg">Large Accessible</option>
                </Select>
                <Select label="Animation" value={draft.customisations.animation_preset} onChange={(e) => setDraft({ ...draft, customisations: { ...draft.customisations, animation_preset: e.target.value } })}>
                  <option value="subtle">Subtle Editorial</option>
                  <option value="royal_reveal">Royal Envelope Reveal</option>
                  <option value="none">Reduced Motion</option>
                </Select>
              </div>

              <div className="border-t border-gold/20 pt-3 space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-charcoal/70">Visible Sections</p>
                <div className="grid grid-cols-2 gap-1.5 text-xs">
                  {draft.sections.map((sec, idx) => (
                    <label key={sec.section_key} className="flex items-center gap-2 capitalize">
                      <input
                        type="checkbox"
                        checked={sec.is_visible}
                        onChange={(e) => {
                          const next = [...draft.sections];
                          next[idx] = { ...sec, is_visible: e.target.checked };
                          setDraft({ ...draft, sections: next });
                        }}
                      />
                      {sec.section_key}
                    </label>
                  ))}
                </div>
              </div>

              <div className="border-t border-gold/20 pt-3 space-y-3">
                <label className="flex items-center gap-2 text-sm font-medium text-forest">
                  <input
                    type="checkbox"
                    checked={draft.customisations.gift_enabled}
                    onChange={(e) => setDraft({ ...draft, customisations: { ...draft.customisations, gift_enabled: e.target.checked } })}
                  />
                  Enable Gift / UPI Shagun Box
                </label>
                {draft.customisations.gift_enabled && (
                  <>
                    <Select label="Account Side" value={draft.customisations.gift_side} onChange={(e) => setDraft({ ...draft, customisations: { ...draft.customisations, gift_side: e.target.value } })}>
                      <option value="both">Both Families</option>
                      <option value="bride">Bride Side</option>
                      <option value="groom">Groom Side</option>
                    </Select>
                    <Input label="UPI ID" placeholder="couple@okicici" value={draft.customisations.gift_upi_id || ""} onChange={(e) => setDraft({ ...draft, customisations: { ...draft.customisations, gift_upi_id: e.target.value } })} />
                    <input type="file" accept="image/*" onChange={handleGiftQrUpload} className="text-xs" />
                  </>
                )}
              </div>
            </Card>
          )}

          {activeTab === "publish" && (
            <Card className="space-y-4">
              <h2 className="font-serif text-2xl font-semibold text-forest">Publish, Share & Versions</h2>
              <Input label="Custom URL Slug" value={draft.slug} onChange={(e) => setDraft({ ...draft, slug: e.target.value })} />
              <p className="text-xs text-charcoal/70">Public URL: <code>/i/{draft.slug}</code></p>

              <div className="flex flex-wrap gap-2">
                {!draft.is_paid && draft.template?.is_premium && (
                  <Button variant="secondary" onClick={() => setCheckoutModalOpen(true)}>
                    <CreditCard className="h-4 w-4" /> Unlock Publishing
                  </Button>
                )}
                <Button onClick={() => publishMutation.mutate()}>Publish Invitation</Button>
                <Button variant="outline" onClick={() => apiDownload(`/invitations/${id}/qr`, `${draft.slug}-qr.png`)}>
                  <QrCode className="h-4 w-4" /> QR Code
                </Button>
                <Button variant="outline" onClick={() => apiDownload(`/invitations/${id}/download-pdf`, `${draft.slug}.pdf`)}>
                  <Download className="h-4 w-4" /> PDF Keepsake
                </Button>
              </div>

              <div className="flex flex-wrap gap-2 pt-2">
                <Button variant="ghost" size="sm" onClick={() => navigate(`/dashboard/invitations/${id}/guests`)}>
                  Manage Guests & RSVPs →
                </Button>
                {draft.status === "published" && (
                  <Button variant="ghost" size="sm" onClick={() => window.open(`/i/${draft.slug}`, "_blank")}>
                    Open Live Guest Page ↗
                  </Button>
                )}
              </div>

              <div className="border-t border-gold/20 pt-3 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-forest">
                  <History className="h-3.5 w-3.5" /> Version History & Rollback
                </div>
                {(versionsRes?.data || []).slice(0, 5).map((v: any) => (
                  <div key={v.id} className="flex items-center justify-between rounded-lg border border-gold/20 px-3 py-2 text-xs">
                    <span>v{v.version_number} — {v.change_summary}</span>
                    <button type="button" className="text-forest font-semibold hover:underline" onClick={() => rollbackMutation.mutate(v.id)}>
                      Restore
                    </button>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>

        {/* RIGHT COLUMN: Live Real-Time Preview */}
        <div className={`lg:col-span-7 space-y-3 ${!mobileShowPreview ? "hidden lg:block" : ""}`}>
          <div className="flex items-center justify-between rounded-2xl border border-gold/25 bg-ivory-paper px-4 py-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-forest">Real-Time Invitation Preview</span>
            <div className="flex items-center gap-1.5">
              <Button size="sm" variant={device === "mobile" ? "primary" : "ghost"} onClick={() => setDevice("mobile")}><Smartphone className="h-4 w-4" /></Button>
              <Button size="sm" variant={device === "tablet" ? "primary" : "ghost"} onClick={() => setDevice("tablet")}><Tablet className="h-4 w-4" /></Button>
              <Button size="sm" variant={device === "desktop" ? "primary" : "ghost"} onClick={() => setDevice("desktop")}><Monitor className="h-4 w-4" /></Button>
              <Button size="sm" variant="ghost" onClick={() => setFullscreenPreview(true)}><Maximize2 className="h-4 w-4" /></Button>
            </div>
          </div>

          <div className="flex justify-center rounded-3xl border border-gold/25 bg-ivory-warm p-4">
            <div className={`w-full transition-all duration-300 ${previewWidth}`}>
              <ConfigurableInvitationView invitation={draft} />
            </div>
          </div>
        </div>
      </div>

      {/* Fullscreen Preview */}
      <Modal open={fullscreenPreview} onClose={() => setFullscreenPreview(false)} title="Full-Screen Invitation Preview" size="xl">
        <ConfigurableInvitationView invitation={draft} />
      </Modal>

      {/* Template Switcher Modal */}
      <Modal open={switchModalOpen} onClose={() => setSwitchModalOpen(false)} title="Switch Template (Preserves All Your Data)" size="xl">
        <div className="grid gap-4 sm:grid-cols-3">
          {(allTemplatesRes?.data || []).map((t) => (
            <div key={t.id} className="rounded-xl border border-gold/30 p-3 space-y-2">
              <img src={t.thumbnail_url} alt={t.name} className="h-44 w-full rounded-lg object-cover" />
              <div className="font-serif text-lg font-semibold text-forest">{t.name}</div>
              <Button size="sm" className="w-full" onClick={() => switchTplMutation.mutate(t.id)}>Select</Button>
            </div>
          ))}
        </div>
      </Modal>

      {/* Razorpay Checkout Modal */}
      <Modal open={checkoutModalOpen} onClose={() => setCheckoutModalOpen(false)} title="Activate & Publish Invitation" size="md">
        <div className="space-y-4">
          <Select label="Select Plan" value={selectedPlanId} onChange={(e) => setSelectedPlanId(e.target.value)}>
            {(plansRes?.data || []).filter((p) => p.amount_minor > 0).map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} — {formatMoneyMinor(p.amount_minor, p.currency, currency)} ({p.guest_limit} guests)
              </option>
            ))}
          </Select>
          <Input label="Coupon Code (Optional)" placeholder="PRANAYA10 or KERALA500" value={couponCode} onChange={(e) => setCouponCode(e.target.value.toUpperCase())} />
          <Button className="w-full" onClick={handleCheckout}>Proceed to Razorpay Checkout</Button>
        </div>
      </Modal>
    </div>
  );
};
