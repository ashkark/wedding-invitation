import React, { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Check, ArrowLeft, Smartphone, Monitor } from "lucide-react";
import { apiRequest } from "@/services/apiClient";
import { TemplateItem } from "@/types/api";
import { useAuthStore } from "@/stores/authStore";
import { useUiStore } from "@/stores/uiStore";
import { formatMoneyMinor } from "@/utils/i18n";
import { Badge, Button, Card, Skeleton } from "@/components/ui/DesignSystem";

export const TemplateDetailPage: React.FC = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { currency, pushToast } = useUiStore();
  const [viewMode, setViewMode] = useState<"desktop" | "mobile">("desktop");

  const { data, isLoading } = useQuery({
    queryKey: ["template-detail", slug],
    queryFn: () => apiRequest<TemplateItem>(`/templates/${slug}`, { skipAuth: true }),
  });

  const startInvite = useMutation({
    mutationFn: (tpl: TemplateItem) =>
      apiRequest<any>("/invitations", {
        method: "POST",
        body: JSON.stringify({
          template_id: tpl.id,
          title: `${tpl.name} Celebration`,
          wedding_category: tpl.tradition_type === "modern" ? "western" : "indian_traditional",
          religion_style: tpl.religion?.toLowerCase() || "hindu",
          invitation_language: tpl.default_language || "en",
        }),
      }),
    onSuccess: (res) => {
      pushToast("Draft invitation initialized!", "success");
      navigate(`/builder/${res.data.id}`);
    },
    onError: () => {
      if (!user) navigate(`/login?next=/templates/${slug}`);
    },
  });

  if (isLoading) return <div className="mx-auto max-w-6xl p-8"><Skeleton className="h-[520px]" /></div>;
  const tpl = data?.data;
  if (!tpl) return <div className="p-16 text-center">Template not found.</div>;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <button onClick={() => navigate(-1)} className="inline-flex items-center gap-2 text-sm text-forest hover:underline">
        <ArrowLeft className="h-4 w-4" /> Back to Marketplace
      </button>

      <div className="grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-widest text-gold-deep">Interactive Design Preview</span>
            <div className="flex gap-2">
              <Button size="sm" variant={viewMode === "desktop" ? "primary" : "outline"} onClick={() => setViewMode("desktop")}>
                <Monitor className="h-3.5 w-3.5" /> Desktop
              </Button>
              <Button size="sm" variant={viewMode === "mobile" ? "primary" : "outline"} onClick={() => setViewMode("mobile")}>
                <Smartphone className="h-3.5 w-3.5" /> Mobile
              </Button>
            </div>
          </div>
          <div className="flex justify-center rounded-3xl border border-gold/30 bg-ivory-warm p-6">
            <img
              src={viewMode === "desktop" ? tpl.preview_desktop_url : tpl.preview_mobile_url}
              alt={tpl.name}
              className={viewMode === "desktop" ? "w-full rounded-xl shadow-lg" : "max-h-[620px] rounded-3xl border-4 border-charcoal shadow-2xl"}
            />
          </div>
        </div>

        <div className="lg:col-span-5 space-y-6">
          <Card className="space-y-5">
            <div className="flex items-center justify-between">
              <Badge variant="gold">{tpl.code}</Badge>
              <Badge variant="forest">{tpl.is_premium ? formatMoneyMinor(tpl.price_minor, tpl.currency, currency) : "Free"}</Badge>
            </div>
            <h1 className="font-serif text-4xl font-semibold text-forest">{tpl.name}</h1>
            <p className="text-sm leading-relaxed text-charcoal/80">{tpl.description}</p>

            <div className="flex flex-wrap gap-2">
              <Badge>{tpl.category_name}</Badge>
              {tpl.state && <Badge variant="sage">{tpl.state}</Badge>}
              {tpl.religion && <Badge variant="rose">{tpl.religion}</Badge>}
              <Badge>{tpl.luxury_tier}</Badge>
            </div>

            <div className="space-y-2 border-t border-gold/20 pt-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-charcoal/70">Included Color Palettes</p>
              <div className="flex flex-wrap gap-2">
                {tpl.palettes.map((p) => (
                  <div key={p.id} className="flex items-center gap-2 rounded-full border border-gold/30 px-3 py-1 text-xs">
                    <span className="h-3 w-3 rounded-full" style={{ backgroundColor: p.primary_hex }} />
                    <span className="h-3 w-3 rounded-full" style={{ backgroundColor: p.accent_hex }} />
                    <span>{p.name}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2 border-t border-gold/20 pt-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-charcoal/70">Supported Invitation Modules</p>
              <div className="grid grid-cols-2 gap-1.5 text-xs text-charcoal/80">
                {(tpl.supported_sections || []).map((s) => (
                  <div key={s} className="flex items-center gap-1.5 capitalize">
                    <Check className="h-3.5 w-3.5 text-forest" /> {s}
                  </div>
                ))}
              </div>
            </div>

            <Button size="lg" className="w-full" loading={startInvite.isPending} onClick={() => startInvite.mutate(tpl)}>
              Customize & Use This Template
            </Button>
          </Card>
        </div>
      </div>
    </div>
  );
};
