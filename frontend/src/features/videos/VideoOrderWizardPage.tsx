import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Check, Upload, ArrowRight, ArrowLeft } from "lucide-react";
import { apiRequest } from "@/services/apiClient";
import { VideoTemplateItem } from "@/types/api";
import { useAuthStore } from "@/stores/authStore";
import { useUiStore } from "@/stores/uiStore";
import { LANGUAGE_OPTIONS, formatMoneyMinor } from "@/utils/i18n";
import { Badge, Button, Card, Input, Select, Textarea } from "@/components/ui/DesignSystem";

export const VideoOrderWizardPage: React.FC = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { currency, pushToast } = useUiStore();

  const [step, setStep] = useState(1);
  const [selectedPkgId, setSelectedPkgId] = useState("");
  const [brideName, setBrideName] = useState("");
  const [groomName, setGroomName] = useState("");
  const [weddingDate, setWeddingDate] = useState("");
  const [engagementDate, setEngagementDate] = useState("");
  const [preferredLang, setPreferredLang] = useState("en");
  const [weddingLocation, setWeddingLocation] = useState("");
  const [desiredText, setDesiredText] = useState("");
  const [colorScheme, setColorScheme] = useState("Ivory & Forest Gold");
  const [preferredMusic, setPreferredMusic] = useState("Malabar Classical Flute");
  const [videoConcept, setVideoConcept] = useState("");
  const [specialInstructions, setSpecialInstructions] = useState("");
  const [deliveryMethod, setDeliveryMethod] = useState("all");
  const [customerEmail, setCustomerEmail] = useState(user?.email || "");
  const [customerWhatsapp, setCustomerWhatsapp] = useState(user?.phone || "");
  const [photos, setPhotos] = useState<{ file: File; category: string }[]>([]);
  const [consentConfirmed, setConsentConfirmed] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const { data: vidRes, isLoading } = useQuery({
    queryKey: ["video-detail", slug],
    queryFn: () => apiRequest<VideoTemplateItem>(`/videos/${slug}`, { skipAuth: true }),
  });

  const video = vidRes?.data;

  useEffect(() => {
    if (video?.packages?.length && !selectedPkgId) {
      setSelectedPkgId(video.packages[0].id);
    }
  }, [video, selectedPkgId]);

  const selectedPkg = video?.packages.find((p) => p.id === selectedPkgId);

  const handleFiles = (e: React.ChangeEvent<HTMLInputElement>, cat: string) => {
    const files = Array.from(e.target.files || []);
    setPhotos((prev) => [...prev, ...files.map((file) => ({ file, category: cat }))]);
  };

  const handleSubmitOrder = async () => {
    if (!user) {
      navigate(`/login?next=/videos/${slug}/order`);
      return;
    }
    if (!video || !consentConfirmed) {
      pushToast("Please confirm privacy consent for photo processing.", "error");
      return;
    }
    setSubmitting(true);
    try {
      const orderRes = await apiRequest<any>("/video-orders", {
        method: "POST",
        body: JSON.stringify({
          video_template_id: video.id,
          pricing_id: selectedPkgId || null,
          bride_name: brideName,
          groom_name: groomName,
          wedding_date: weddingDate || null,
          engagement_date: engagementDate || null,
          preferred_language: preferredLang,
          wedding_location: weddingLocation || null,
          desired_text: desiredText || null,
          preferred_color_scheme: colorScheme,
          preferred_music: preferredMusic,
          video_concept: videoConcept || null,
          special_instructions: specialInstructions || null,
          customer_email: customerEmail,
          customer_whatsapp: customerWhatsapp,
          delivery_method: deliveryMethod,
        }),
      });
      const order = orderRes.data;

      for (const item of photos) {
        const fd = new FormData();
        fd.append("file", item.file);
        fd.append("photo_category", item.category);
        fd.append("consent_confirmed", "true");
        await apiRequest(`/video-orders/${order.id}/photos`, { method: "POST", body: fd });
      }

      if (selectedPkg && !selectedPkg.requires_quote && selectedPkg.amount_minor > 0) {
        try {
          const poRes = await apiRequest<any>("/payments/create-order", {
            method: "POST",
            body: JSON.stringify({ entity_type: "video_order", entity_id: order.id }),
          });
          const ord = poRes.data;
          if ((window as any).Razorpay && ord.razorpay_key_id) {
            const rzp = new (window as any).Razorpay({
              key: ord.razorpay_key_id,
              amount: ord.total_minor,
              currency: ord.currency,
              name: "Pranaya Studio Video",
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
                pushToast("Video order paid & confirmed!", "success");
                navigate("/dashboard/videos");
              },
            });
            rzp.open();
            return;
          }
        } catch {
          // Allow dashboard tracking even if Razorpay test keys are unset locally
        }
      }

      pushToast(`Order ${order.order_number} confirmed! Track progress in your dashboard.`, "success");
      navigate("/dashboard/videos");
    } catch (err: any) {
      pushToast(err.message || "Could not submit order", "error");
    } finally {
      setSubmitting(false);
    }
  };

  if (isLoading || !video) return <div className="p-16 text-center">Loading Video Studio...</div>;

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 space-y-8">
      <div className="space-y-2">
        <Badge variant="gold">15-Step Guided Custom Video Order</Badge>
        <h1 className="font-serif text-4xl font-semibold text-forest">{video.title}</h1>
        <div className="flex gap-2 pt-2">
          {[
            [1, "1-3. Sample & Package"],
            [2, "4-6. Couple & Photos"],
            [3, "7-10. Details & Style"],
            [4, "11-15. Delivery & Confirm"],
          ].map(([num, label]) => (
            <button
              key={String(num)}
              type="button"
              onClick={() => setStep(Number(num))}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium ${
                step === num ? "bg-forest text-ivory" : "bg-white border border-gold/30 text-charcoal"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {step === 1 && (
        <Card className="space-y-5">
          <img src={video.sample_video_url} alt={video.title} className="h-64 w-full rounded-2xl object-cover bg-forest" />
          <p className="text-sm text-charcoal/80">{video.description}</p>
          <div className="grid gap-4 sm:grid-cols-3">
            {video.packages.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedPkgId(p.id)}
                className={`text-left rounded-2xl border p-4 space-y-2 transition-all ${
                  selectedPkgId === p.id ? "border-forest bg-forest/5 ring-2 ring-forest/20" : "border-gold/30 bg-white"
                }`}
              >
                <div className="font-semibold text-forest">{p.package_name}</div>
                <div className="font-serif text-2xl font-bold text-forest">
                  {p.requires_quote ? "Quotation" : formatMoneyMinor(p.amount_minor, p.currency, currency)}
                </div>
                <ul className="space-y-1 text-xs text-charcoal/75">
                  {p.features_json.map((f) => <li key={f} className="flex gap-1.5"><Check className="h-3.5 w-3.5 text-forest shrink-0" />{f}</li>)}
                </ul>
              </button>
            ))}
          </div>
          <div className="flex justify-end"><Button onClick={() => setStep(2)}>Continue <ArrowRight className="h-4 w-4" /></Button></div>
        </Card>
      )}

      {step === 2 && (
        <Card className="space-y-4">
          <h2 className="font-serif text-2xl font-semibold text-forest">Couple Details & Photograph Uploads</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Bride's Name" required value={brideName} onChange={(e) => setBrideName(e.target.value)} />
            <Input label="Groom's Name" required value={groomName} onChange={(e) => setGroomName(e.target.value)} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block rounded-xl border border-dashed border-forest/40 p-4 text-center cursor-pointer hover:bg-ivory-warm">
              <Upload className="mx-auto mb-1 h-5 w-5 text-forest" />
              <span className="text-xs font-medium text-forest">Upload Couple / Individual Photos</span>
              <input type="file" multiple accept="image/*" className="hidden" onChange={(e) => handleFiles(e, "couple")} />
            </label>
            <label className="block rounded-xl border border-dashed border-gold/60 p-4 text-center cursor-pointer hover:bg-ivory-warm">
              <Upload className="mx-auto mb-1 h-5 w-5 text-gold-deep" />
              <span className="text-xs font-medium text-charcoal">Upload Reference Material (Optional)</span>
              <input type="file" multiple className="hidden" onChange={(e) => handleFiles(e, "reference")} />
            </label>
          </div>
          {photos.length > 0 && (
            <p className="text-xs text-forest font-medium">{photos.length} file(s) staged securely for private upload.</p>
          )}
          <label className="flex items-start gap-2 text-xs text-charcoal/80">
            <input type="checkbox" checked={consentConfirmed} onChange={(e) => setConsentConfirmed(e.target.checked)} />
            <span>I consent to Pranaya Studio artists accessing these privately stored photos solely to craft my wedding video.</span>
          </label>
          <div className="flex justify-between">
            <Button variant="outline" onClick={() => setStep(1)}><ArrowLeft className="h-4 w-4" /> Back</Button>
            <Button disabled={!brideName || !groomName} onClick={() => setStep(3)}>Continue <ArrowRight className="h-4 w-4" /></Button>
          </div>
        </Card>
      )}

      {step === 3 && (
        <Card className="space-y-4">
          <h2 className="font-serif text-2xl font-semibold text-forest">Wedding Details, Language & Music</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <Input label="Wedding Date" type="date" value={weddingDate} onChange={(e) => setWeddingDate(e.target.value)} />
            <Input label="Engagement Date (Optional)" type="date" value={engagementDate} onChange={(e) => setEngagementDate(e.target.value)} />
            <Select label="Preferred Video Language" value={preferredLang} onChange={(e) => setPreferredLang(e.target.value)}>
              {LANGUAGE_OPTIONS.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
            </Select>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Wedding Venue / City" placeholder="Kochi, Kerala" value={weddingLocation} onChange={(e) => setWeddingLocation(e.target.value)} />
            <Input label="Preferred Colour Scheme" value={colorScheme} onChange={(e) => setColorScheme(e.target.value)} />
          </div>
          <Input label="Preferred Music / Theme" value={preferredMusic} onChange={(e) => setPreferredMusic(e.target.value)} />
          <Textarea label="Desired Invitation Text & Names" rows={2} value={desiredText} onChange={(e) => setDesiredText(e.target.value)} />
          <Textarea label="Special Instructions / Concept Notes" rows={2} value={specialInstructions} onChange={(e) => setSpecialInstructions(e.target.value)} />
          <div className="flex justify-between">
            <Button variant="outline" onClick={() => setStep(2)}><ArrowLeft className="h-4 w-4" /> Back</Button>
            <Button onClick={() => setStep(4)}>Review & Delivery <ArrowRight className="h-4 w-4" /></Button>
          </div>
        </Card>
      )}

      {step === 4 && (
        <Card className="space-y-4">
          <h2 className="font-serif text-2xl font-semibold text-forest">Delivery Details & Order Confirmation</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Email Address" type="email" required value={customerEmail} onChange={(e) => setCustomerEmail(e.target.value)} />
            <Input label="WhatsApp Number" required placeholder="+919876543210" value={customerWhatsapp} onChange={(e) => setCustomerWhatsapp(e.target.value)} />
          </div>
          <Select label="Delivery Preference" value={deliveryMethod} onChange={(e) => setDeliveryMethod(e.target.value)}>
            <option value="all">Dashboard + Email + WhatsApp Delivery</option>
            <option value="dashboard_and_email">Dashboard + Email Only</option>
            <option value="whatsapp_and_email">WhatsApp + Email</option>
          </Select>

          <div className="rounded-xl bg-ivory-warm p-4 text-sm space-y-1">
            <div><strong>Couple:</strong> {brideName} & {groomName}</div>
            <div><strong>Package:</strong> {selectedPkg?.package_name} ({selectedPkg?.requires_quote ? "Quote Request" : formatMoneyMinor(selectedPkg?.amount_minor || 0, selectedPkg?.currency || "INR", currency)})</div>
            <div><strong>Photos Attached:</strong> {photos.length}</div>
          </div>

          <div className="flex justify-between">
            <Button variant="outline" onClick={() => setStep(3)}><ArrowLeft className="h-4 w-4" /> Back</Button>
            <Button loading={submitting} disabled={!customerEmail || !customerWhatsapp} onClick={handleSubmitOrder}>
              {selectedPkg?.requires_quote ? "Request Custom Quotation" : "Confirm Order & Pay"}
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
};
