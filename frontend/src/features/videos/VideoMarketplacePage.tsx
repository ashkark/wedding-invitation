import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Play, Film, Clock, Sparkles } from "lucide-react";
import { apiRequest } from "@/services/apiClient";
import { VideoTemplateItem } from "@/types/api";
import { useUiStore } from "@/stores/uiStore";
import { formatMoneyMinor } from "@/utils/i18n";
import { Badge, Button, Card, Modal, Select, Skeleton } from "@/components/ui/DesignSystem";

export const VideoMarketplacePage: React.FC = () => {
  const { currency } = useUiStore();
  const [category, setCategory] = useState("");
  const [orientation, setOrientation] = useState("");
  const [sampleModal, setSampleModal] = useState<VideoTemplateItem | null>(null);

  const { data: catRes } = useQuery({
    queryKey: ["video-categories"],
    queryFn: () => apiRequest<any[]>("/videos/categories", { skipAuth: true }),
  });

  const { data: videosRes, isLoading } = useQuery({
    queryKey: ["videos-catalog", category, orientation],
    queryFn: () =>
      apiRequest<VideoTemplateItem[]>(
        `/videos?category=${encodeURIComponent(category)}&orientation=${encodeURIComponent(orientation)}`,
        { skipAuth: true }
      ),
  });

  const videos = videosRes?.data || [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-10">
      <div className="rounded-3xl border border-gold/35 bg-forest p-8 text-ivory sm:p-12">
        <div className="max-w-3xl space-y-4">
          <Badge variant="gold"><Film className="mr-1.5 h-3.5 w-3.5" /> Bespoke Artist-Crafted Wedding Films</Badge>
          <h1 className="font-serif text-4xl font-semibold sm:text-5xl">
            Turn Your Love Story Into a Beautiful Moving Memory.
          </h1>
          <p className="text-sm text-ivory/80 leading-relaxed">
            Every video is custom-animated, colour-graded, and synchronized to music by our studio motion editors—never generic auto-AI slop.
          </p>
        </div>
      </div>

      {/* Category & Orientation Filter Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setCategory("")}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
              category === "" ? "bg-forest text-ivory" : "bg-white border border-gold/30 text-charcoal"
            }`}
          >
            All 15 Categories
          </button>
          {(catRes?.data || []).map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategory(c.slug)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                category === c.slug ? "bg-forest text-ivory" : "bg-white border border-gold/30 text-charcoal hover:border-forest"
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>
        <div className="w-44">
          <Select value={orientation} onChange={(e) => setOrientation(e.target.value)}>
            <option value="">All Orientations</option>
            <option value="portrait">Portrait (Reels / WhatsApp)</option>
            <option value="landscape">Landscape (16:9 Cinema)</option>
            <option value="square">Square (Feed)</option>
          </Select>
        </div>
      </div>

      {isLoading ? (
        <div className="grid gap-6 md:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-80" />)}
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {videos.map((v) => (
            <Card key={v.id} className="flex flex-col justify-between overflow-hidden p-0">
              <div>
                <div className="relative bg-forest cursor-pointer group" onClick={() => setSampleModal(v)}>
                  <img src={v.thumbnail_url} alt={v.title} className="h-56 w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                  <div className="absolute inset-0 flex items-center justify-center bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-gold px-4 py-2 text-xs font-semibold text-charcoal">
                      <Play className="h-3.5 w-3.5" /> Watch Sample
                    </span>
                  </div>
                  <div className="absolute bottom-3 left-3 flex gap-1.5">
                    <Badge variant="forest">{v.resolution}</Badge>
                    <Badge variant="neutral"><Clock className="mr-1 h-3 w-3" /> {v.duration_seconds}s</Badge>
                  </div>
                </div>
                <div className="p-5 space-y-2">
                  <span className="text-xs font-medium text-gold-deep">{v.category_name} · {v.orientation}</span>
                  <h2 className="font-serif text-2xl font-semibold text-forest">{v.title}</h2>
                  <p className="text-xs text-charcoal/75 line-clamp-2">{v.description}</p>
                </div>
              </div>
              <div className="border-t border-gold/20 p-4 flex items-center justify-between">
                <div>
                  <span className="block text-[11px] text-charcoal/60">Starting from</span>
                  <span className="font-serif text-xl font-bold text-forest">
                    {formatMoneyMinor(v.starting_price_minor, v.currency, currency)}
                  </span>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => setSampleModal(v)}>Preview</Button>
                  <Link to={`/videos/${v.slug}/order`}>
                    <Button size="sm">Order Custom</Button>
                  </Link>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Modal Sample Player (no autoplay with sound) */}
      <Modal open={!!sampleModal} onClose={() => setSampleModal(null)} title={sampleModal?.title || "Sample Video"} size="lg">
        {sampleModal && (
          <div className="space-y-4">
            {sampleModal.sample_video_url.endsWith(".mp4") ? (
              <video src={sampleModal.sample_video_url} controls muted playsInline className="w-full rounded-xl bg-black max-h-[60vh]" />
            ) : (
              <div className="rounded-2xl overflow-hidden border border-gold/30 bg-forest">
                <img src={sampleModal.sample_video_url} alt={sampleModal.title} className="w-full object-contain max-h-96" />
              </div>
            )}
            <p className="text-sm text-charcoal/80">{sampleModal.description}</p>
            <div className="grid gap-3 sm:grid-cols-3">
              {sampleModal.packages.map((p) => (
                <div key={p.id} className="rounded-xl border border-gold/30 p-3 text-xs space-y-1">
                  <div className="font-semibold text-forest">{p.package_name}</div>
                  <div className="font-serif text-lg font-bold text-forest">
                    {p.requires_quote ? "Custom Quote" : formatMoneyMinor(p.amount_minor, p.currency, currency)}
                  </div>
                  <div className="text-charcoal/65">{p.delivery_days} days · {p.revisions_included} revisions</div>
                </div>
              ))}
            </div>
            <div className="flex justify-end">
              <Link to={`/videos/${sampleModal.slug}/order`}>
                <Button><Sparkles className="h-4 w-4" /> Customize & Order This Video</Button>
              </Link>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
