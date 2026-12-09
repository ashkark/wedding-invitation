import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Check,
  Copy,
  CreditCard,
  ExternalLink,
  Music,
  Play,
  QrCode,
  Search,
  Share2,
  Square,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { apiDownload, apiRequest } from "@/services/apiClient";
import { InvitationData, TemplateItem } from "@/types/api";
import { GiftMethodItem } from "@/stores/localDraftStore";
import { useUiStore } from "@/stores/uiStore";
import { formatMoneyMinor } from "@/utils/i18n";
import { Badge, Button, Input, Modal, Select } from "@/components/ui/DesignSystem";
import { TemplatePreviewButton } from "@/features/templates/demo/TemplateDemo";

export const CARD_22_LANGUAGES = [
  { code: "en", label: "English" },
  { code: "ml", label: "Malayalam (മലയാളം)" },
  { code: "ta", label: "Tamil (தமிழ்)" },
  { code: "te", label: "Telugu (తెలుగు)" },
  { code: "kn", label: "Kannada (ಕನ್ನಡ)" },
  { code: "hi", label: "Hindi (हिन्दी)" },
  { code: "zh-CN", label: "简体中文" },
  { code: "zh-TW", label: "繁體中文" },
  { code: "es", label: "Español" },
  { code: "ar", label: "العربية (RTL)" },
  { code: "fr", label: "Français" },
  { code: "pt", label: "Português" },
  { code: "ru", label: "Русский" },
  { code: "id", label: "Bahasa Indonesia" },
  { code: "de", label: "Deutsch" },
  { code: "ja", label: "日本語" },
  { code: "tr", label: "Türkçe" },
  { code: "pl", label: "Polski" },
  { code: "vi", label: "Tiếng Việt" },
  { code: "ko", label: "한국어" },
  { code: "ms", label: "Bahasa Melayu" },
  { code: "it", label: "Italiano" },
];

export const GIFT_METHOD_CATEGORIES = {
  featured: ["PayPal", "Wise", "Venmo", "Gift registry", "UPI"],
  other: [
    "QR image",
    "Cash App",
    "Revolut",
    "Zelle",
    "SEPA",
    "Pix",
    "Bank",
    "VietQR",
    "Taiwan bank",
    "LINE Pay",
    "Message",
  ],
};

/* ---------------- 1. 4-Step Onboarding Tour ---------------- */
export const OnboardingTourCard: React.FC<{
  step: number;
  onNext: () => void;
  onBack: () => void;
  onClose: () => void;
}> = ({ step, onNext, onBack, onClose }) => {
  const steps = [
    { title: "Welcome! Let's start editing", body: "Click any field to edit. All changes are saved automatically!" },
    { title: "Switch Modes", body: "Click Preview to see your invitation, or click Edit to keep filling in details." },
    { title: "Change Template", body: "Click the template selector at the top to choose a different design. Your content will be preserved!" },
    { title: "Congratulations!", body: "When you're done, click Publish to activate your link and share your invitation with guests." },
  ];
  const cur = steps[step - 1] || steps[0];
  return (
    <div className="fixed bottom-6 left-1/2 z-50 w-[92vw] max-w-sm -translate-x-1/2 rounded-2xl border border-gold/40 bg-white p-5 shadow-2xl">
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-serif text-xl font-bold text-forest">{cur.title}</h3>
        <button type="button" onClick={onClose} className="rounded-full p-1 text-charcoal/50 hover:bg-ivory-warm">
          <X className="h-4 w-4" />
        </button>
      </div>
      <p className="mt-1.5 text-sm text-charcoal/80">{cur.body}</p>
      <div className="mt-4 flex items-center justify-between">
        <span className="text-xs font-medium text-charcoal/60">{step} of 4</span>
        <div className="flex gap-2">
          {step > 1 && (
            <Button variant="outline" size="sm" onClick={onBack}>Back</Button>
          )}
          <Button size="sm" onClick={step < 4 ? onNext : onClose}>
            {step < 4 ? "Next" : "Got it"}
          </Button>
        </div>
      </div>
    </div>
  );
};

/* ---------------- 2. Template Switcher Modal ---------------- */
export const TemplateSwitcherModal: React.FC<{
  open: boolean;
  onClose: () => void;
  onSelect: (tpl: TemplateItem) => void;
}> = ({ open, onClose, onSelect }) => {
  const [q, setQ] = useState("");
  const { data } = useQuery({
    queryKey: ["switcher-templates", q],
    enabled: open,
    queryFn: () =>
      apiRequest<TemplateItem[]>(`/templates?q=${encodeURIComponent(q)}&page=1&page_size=48`, {
        skipAuth: true,
      }),
  });

  return (
    <Modal open={open} onClose={onClose} title="Change Invitation Template (Content Preserved)" size="xl">
      <div className="space-y-4">
        <div className="relative">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-charcoal/50" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search Magnolia Vow, Ivory Seal, Kerala Kasavu, Haveli, Imperial Union, Gilded Salon..."
            className="w-full rounded-xl border border-gold/40 bg-white py-2.5 pl-10 pr-4 text-sm focus:border-forest focus:outline-none"
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {(data?.data || []).map((t) => (
            <div key={t.id} className="rounded-xl border border-gold/30 bg-white p-2.5 space-y-2">
              <img src={t.thumbnail_url} alt={t.name} className="h-44 w-full rounded-lg object-cover" />
              <div className="font-serif text-lg font-semibold text-forest truncate">{t.name}</div>
              <div className="text-[11px] text-charcoal/65 truncate">{t.category_name}</div>
              <div className="flex gap-2">
                <TemplatePreviewButton slug={t.slug} name={t.name} variant="outline" className="flex-1" onUse={() => onSelect(t)} />
                <Button size="sm" className="flex-1" onClick={() => onSelect(t)}>Select</Button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </Modal>
  );
};

/* ---------------- 3. Card Languages Modal (22 Languages) ---------------- */
export const CardLanguagesModal: React.FC<{
  open: boolean;
  onClose: () => void;
  languages: string[];
  primaryLang: string;
  onChange: (langs: string[], primary: string) => void;
}> = ({ open, onClose, languages, primaryLang, onChange }) => {
  const [selectedToAdd, setSelectedToAdd] = useState("ml");

  const move = (idx: number, dir: -1 | 1) => {
    const next = [...languages];
    const target = idx + dir;
    if (target < 0 || target >= next.length) return;
    [next[idx], next[target]] = [next[target], next[idx]];
    onChange(next, next[0]);
  };

  return (
    <Modal open={open} onClose={onClose} title="Manage Card Languages" size="md">
      <div className="space-y-4">
        <p className="text-xs text-charcoal/70">Change or add languages shown on the invitation (up to 22 languages, independent of website UI).</p>
        <div className="space-y-2">
          {languages.map((code, idx) => {
            const label = CARD_22_LANGUAGES.find((l) => l.code === code)?.label || code;
            return (
              <div key={code} className="flex items-center justify-between rounded-xl border border-gold/25 bg-white px-3 py-2 text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-forest">{label}</span>
                  {idx === 0 && <Badge variant="forest">Primary</Badge>}
                </div>
                <div className="flex gap-1.5">
                  <button type="button" onClick={() => move(idx, -1)} className="rounded px-2 py-1 hover:bg-ivory-warm">Move up</button>
                  <button type="button" onClick={() => move(idx, 1)} className="rounded px-2 py-1 hover:bg-ivory-warm">Move down</button>
                  {languages.length > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        const filtered = languages.filter((c) => c !== code);
                        onChange(filtered, filtered[0]);
                      }}
                      className="rounded px-2 py-1 text-red-600 hover:bg-red-50"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex items-end gap-2 border-t border-gold/20 pt-3">
          <div className="flex-1">
            <Select label="Add Language" value={selectedToAdd} onChange={(e) => setSelectedToAdd(e.target.value)}>
              {CARD_22_LANGUAGES.filter((l) => !languages.includes(l.code)).map((l) => (
                <option key={l.code} value={l.code}>{l.label}</option>
              ))}
            </Select>
          </div>
          <Button
            size="sm"
            onClick={() => {
              if (!languages.includes(selectedToAdd)) {
                onChange([...languages, selectedToAdd], primaryLang);
              }
            }}
          >
            Add
          </Button>
        </div>
      </div>
    </Modal>
  );
};

/* ---------------- 4. Invitation Members (Co-Editing) Modal ---------------- */
export const InvitationMembersModal: React.FC<{
  open: boolean;
  onClose: () => void;
  invitationId: string;
  isCloudSaved: boolean;
  onRequireLogin: () => void;
}> = ({ open, onClose, invitationId, isCloudSaved, onRequireLogin }) => {
  const { pushToast } = useUiStore();
  const [partnerEmail, setPartnerEmail] = useState("");

  const { data, refetch } = useQuery({
    queryKey: ["inv-members", invitationId],
    enabled: open && isCloudSaved,
    queryFn: () => apiRequest<any>(`/invitations/${invitationId}/members`),
  });

  if (!isCloudSaved) {
    return (
      <Modal open={open} onClose={onClose} title="Invitation Members" size="md">
        <div className="space-y-4">
          <p className="text-sm text-charcoal/80">Sign in to save your invitation permanently and invite your partner or planner to co-edit.</p>
          <Button className="w-full" onClick={() => { onClose(); onRequireLogin(); }}>Log In to Invite Members</Button>
        </div>
      </Modal>
    );
  }

  return (
    <Modal open={open} onClose={onClose} title="Invitation Members (Co-Editing)" size="md">
      <div className="space-y-4">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-forest">Invite via email (recommended)</p>
          <div className="flex gap-2">
            <Input placeholder="Enter your partner's email" type="email" value={partnerEmail} onChange={(e) => setPartnerEmail(e.target.value)} />
            <Button
              size="sm"
              disabled={!partnerEmail}
              onClick={async () => {
                await apiRequest(`/invitations/${invitationId}/members`, {
                  method: "POST",
                  body: JSON.stringify({ email: partnerEmail, role: "editor" }),
                });
                setPartnerEmail("");
                refetch();
                pushToast("Co-edit invitation sent!", "success");
              }}
            >
              Send invite
            </Button>
          </div>
        </div>

        <div className="border-t border-gold/20 pt-3 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-forest">Copy co-edit invite link</p>
          <div className="flex gap-2">
            <input readOnly value={data?.data?.co_edit_url || ""} className="flex-1 rounded-xl border border-gold/30 bg-ivory-warm px-3 py-2 text-xs" />
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                navigator.clipboard.writeText(data?.data?.co_edit_url || "");
                pushToast("Co-edit link copied!", "success");
              }}
            >
              <Copy className="h-3.5 w-3.5" /> Copy
            </Button>
          </div>
          <button
            type="button"
            onClick={async () => {
              await apiRequest(`/invitations/${invitationId}/members/regenerate-link`, { method: "POST" });
              refetch();
              pushToast("New co-edit link generated (old link revoked).", "info");
            }}
            className="text-xs text-forest hover:underline"
          >
            Generate a new link (revokes the old one)
          </button>
        </div>

        {(data?.data?.members || []).length > 0 && (
          <div className="border-t border-gold/20 pt-3 space-y-2">
            <p className="text-xs font-semibold uppercase text-charcoal/70">Invited Members</p>
            {(data?.data?.members || []).map((m: any) => (
              <div key={m.id} className="flex items-center justify-between text-xs rounded-lg border border-gold/20 px-3 py-2">
                <span>{m.invited_email} ({m.status})</span>
                <button
                  type="button"
                  onClick={async () => {
                    await apiRequest(`/invitations/${invitationId}/members/${m.id}`, { method: "DELETE" });
                    refetch();
                  }}
                  className="text-red-600 hover:underline"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
};

/* ---------------- 5. 58-Track Music Library + Audio Trimmer Modal ---------------- */
export const MusicPickerModal: React.FC<{
  open: boolean;
  onClose: () => void;
  currentMusic: InvitationData["music"];
  onConfirm: (music: InvitationData["music"]) => void;
}> = ({ open, onClose, currentMusic, onConfirm }) => {
  const [tab, setTab] = useState<"library" | "custom">("library");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<any>(null);
  const [startSec, setStartSec] = useState(currentMusic.music_start_sec || 0);
  const [endSec, setEndSec] = useState(currentMusic.music_end_sec || 180);
  const [customTitle, setCustomTitle] = useState("");
  const [customUrl, setCustomUrl] = useState("");
  const [previewPlayingId, setPreviewPlayingId] = useState<string | null>(null);

  const { data: libRes } = useQuery({
    queryKey: ["music-library-58", search],
    enabled: open,
    queryFn: () => apiRequest<any[]>(`/invitations/music-library?q=${encodeURIComponent(search)}`, { skipAuth: true }),
  });

  const formatSec = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

  return (
    <Modal open={open} onClose={onClose} title="Choose Background Music" size="lg">
      <div className="space-y-4">
        <div className="flex gap-2 border-b border-gold/20 pb-2">
          <button type="button" onClick={() => setTab("library")} className={`rounded-full px-4 py-1.5 text-xs font-semibold ${tab === "library" ? "bg-forest text-ivory" : "text-charcoal/70"}`}>
            Library (58 Wedding Songs)
          </button>
          <button type="button" onClick={() => setTab("custom")} className={`rounded-full px-4 py-1.5 text-xs font-semibold ${tab === "custom" ? "bg-forest text-ivory" : "text-charcoal/70"}`}>
            Add Music / Link
          </button>
        </div>

        {tab === "library" ? (
          <>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-charcoal/50" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search songs by title, artist, or mood..."
                  className="w-full rounded-xl border border-gold/30 bg-white py-2 pl-9 pr-3 text-xs focus:border-forest focus:outline-none"
                />
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  onConfirm({ ...currentMusic, source_type: "none", library_track_id: null, track_title: null, artist_name: null, is_enabled: false });
                  onClose();
                }}
              >
                No Music
              </Button>
            </div>

            <div className="max-h-72 overflow-y-auto space-y-1.5 pr-1">
              {(libRes?.data || []).map((tr: any) => (
                <div
                  key={tr.id}
                  onClick={() => {
                    setSelected(tr);
                    setStartSec(0);
                    setEndSec(tr.duration_seconds);
                  }}
                  className={`flex cursor-pointer items-center justify-between rounded-xl border px-3 py-2 text-xs transition-colors ${
                    selected?.id === tr.id ? "border-forest bg-forest/5" : "border-gold/20 bg-white hover:border-forest/40"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setPreviewPlayingId(previewPlayingId === tr.id ? null : tr.id);
                      }}
                      className="rounded-full bg-forest/10 p-1.5 text-forest"
                    >
                      {previewPlayingId === tr.id ? <Square className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                    </button>
                    <div>
                      <div className="font-semibold text-forest">{tr.title}</div>
                      <div className="text-[11px] text-charcoal/65">{tr.artist} · {tr.mood}</div>
                    </div>
                  </div>
                  <span className="font-mono text-charcoal/70">{formatSec(tr.duration_seconds)}</span>
                </div>
              ))}
            </div>

            {selected && (
              <div className="rounded-xl border border-gold/40 bg-ivory-warm p-4 space-y-3">
                <div className="flex justify-between text-xs font-semibold text-forest">
                  <span>Audio Segment Trimmer — {selected.title}</span>
                  <span>{formatSec(startSec)} – {formatSec(endSec)}</span>
                </div>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <label className="space-y-1">
                    <span>Start ({formatSec(startSec)})</span>
                    <input type="range" min={0} max={Math.max(10, selected.duration_seconds - 10)} value={startSec} onChange={(e) => setStartSec(Number(e.target.value))} className="w-full accent-forest" />
                  </label>
                  <label className="space-y-1">
                    <span>End ({formatSec(endSec)})</span>
                    <input type="range" min={Math.min(selected.duration_seconds, startSec + 10)} max={selected.duration_seconds} value={endSec} onChange={(e) => setEndSec(Number(e.target.value))} className="w-full accent-forest" />
                  </label>
                </div>
                <div className="flex justify-end gap-2">
                  <Button variant="ghost" size="sm" onClick={() => setSelected(null)}>Deselect</Button>
                  <Button
                    size="sm"
                    onClick={() => {
                      onConfirm({
                        ...currentMusic,
                        source_type: "library",
                        library_track_id: selected.id,
                        track_title: selected.title,
                        artist_name: selected.artist,
                        is_enabled: true,
                        music_start_sec: startSec,
                        music_end_sec: endSec,
                      });
                      onClose();
                    }}
                  >
                    Confirm Music
                  </Button>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="space-y-3">
            <p className="text-xs text-charcoal/75">Paste a YouTube or direct audio URL to attach your song preference.</p>
            <Input label="Song Title" placeholder="Our Special Song" value={customTitle} onChange={(e) => setCustomTitle(e.target.value)} />
            <Input label="Audio / YouTube Link" placeholder="https://youtu.be/..." value={customUrl} onChange={(e) => setCustomUrl(e.target.value)} />
            <Button
              disabled={!customTitle}
              onClick={() => {
                onConfirm({
                  ...currentMusic,
                  source_type: "custom_upload",
                  track_title: customTitle,
                  artist_name: "Custom Track",
                  audio_url: customUrl || null,
                  is_enabled: true,
                });
                onClose();
              }}
            >
              Use This Song
            </Button>
          </div>
        )}
      </div>
    </Modal>
  );
};

/* ---------------- 6. 15-Method Gift Box Modal ---------------- */
export const GiftMethodModal: React.FC<{
  open: boolean;
  onClose: () => void;
  onAdd: (item: GiftMethodItem) => void;
}> = ({ open, onClose, onAdd }) => {
  const [selectedMethod, setSelectedMethod] = useState<string | null>(null);
  const [forWho, setForWho] = useState("Groom");
  const [handle, setHandle] = useState("");
  const [bankName, setBankName] = useState("");
  const [holder, setHolder] = useState("");
  const [routing, setRouting] = useState("");
  const [sortCode, setSortCode] = useState("");
  const [bsb, setBsb] = useState("");
  const [iban, setIban] = useState("");
  const [swift, setSwift] = useState("");
  const [country, setCountry] = useState("India");
  const [hideQr, setHideQr] = useState(false);

  const resetAndClose = () => {
    setSelectedMethod(null);
    setHandle("");
    setBankName("");
    setHolder("");
    onClose();
  };

  return (
    <Modal open={open} onClose={resetAndClose} title={selectedMethod ? `Configure ${selectedMethod}` : "Choose a Gift Method"} size="md">
      {!selectedMethod ? (
        <div className="space-y-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-forest mb-2">Featured</p>
            <div className="grid grid-cols-3 gap-2">
              {GIFT_METHOD_CATEGORIES.featured.map((m) => (
                <button key={m} type="button" onClick={() => setSelectedMethod(m)} className="rounded-xl border border-gold/40 bg-white py-2.5 px-2 text-xs font-semibold text-forest hover:bg-forest hover:text-ivory transition-colors">
                  {m}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-charcoal/70 mb-2">Other Global & Regional Methods</p>
            <div className="grid grid-cols-3 gap-2">
              {GIFT_METHOD_CATEGORIES.other.map((m) => (
                <button key={m} type="button" onClick={() => setSelectedMethod(m)} className="rounded-xl border border-gold/25 bg-ivory-paper py-2 px-2 text-xs text-charcoal hover:border-forest transition-colors">
                  {m}
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <Select label="For" value={forWho} onChange={(e) => setForWho(e.target.value)}>
            <option value="Groom">Groom</option>
            <option value="Bride">Bride</option>
            <option value="Both Families">Both Families</option>
            <option value="Custom">Custom</option>
          </Select>

          {selectedMethod === "Bank" || selectedMethod === "Taiwan bank" || selectedMethod === "SEPA" ? (
            <>
              <Input label="Bank Name*" required value={bankName} onChange={(e) => setBankName(e.target.value)} />
              <Input label="Account Holder Name*" required value={holder} onChange={(e) => setHolder(e.target.value)} />
              <Input label="Account Number / IBAN" value={handle} onChange={(e) => setHandle(e.target.value)} />
              <div className="grid grid-cols-2 gap-2">
                <Input label="IFSC / Routing (US)" value={routing} onChange={(e) => setRouting(e.target.value)} />
                <Input label="Sort Code (UK) / BSB (AU)" value={sortCode || bsb} onChange={(e) => { setSortCode(e.target.value); setBsb(e.target.value); }} />
                <Input label="SWIFT / BIC" value={swift} onChange={(e) => setSwift(e.target.value)} />
                <Input label="Country" value={country} onChange={(e) => setCountry(e.target.value)} />
              </div>
            </>
          ) : (
            <Input
              label={`${selectedMethod} Handle / ID / Link*`}
              required
              placeholder={selectedMethod === "UPI" ? "couple@okicici" : "@username or URL"}
              value={handle}
              onChange={(e) => setHandle(e.target.value)}
            />
          )}

          <label className="flex items-center gap-2 text-xs text-charcoal/80">
            <input type="checkbox" checked={hideQr} onChange={(e) => setHideQr(e.target.checked)} />
            Hide QR code (show text details only)
          </label>

          <div className="flex justify-between pt-2">
            <Button variant="ghost" size="sm" onClick={() => setSelectedMethod(null)}>← All Methods</Button>
            <Button
              size="sm"
              disabled={!handle && !bankName}
              onClick={() => {
                onAdd({
                  id: `gift-${Date.now()}`,
                  method: selectedMethod,
                  for_who: forWho,
                  title_label: `${forWho} - ${bankName || selectedMethod}`,
                  handle_or_account: handle || iban || bankName,
                  bank_name: bankName || undefined,
                  account_holder: holder || undefined,
                  routing_number: routing || undefined,
                  sort_code: sortCode || undefined,
                  iban: iban || undefined,
                  swift_bic: swift || undefined,
                  country,
                  hide_qr: hideQr,
                });
                resetAndClose();
              }}
            >
              Add Gift Method
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
};

/* ---------------- 7. Review Your Details Checklist Modal ---------------- */
export const ReviewDetailsModal: React.FC<{
  open: boolean;
  onClose: () => void;
  draft: InvitationData;
  isGuestDeviceOnly: boolean;
  onPublishAnyway: () => void;
}> = ({ open, onClose, draft, isGuestDeviceOnly, onPublishAnyway }) => {
  const cs = draft.customisations.custom_styles || {};
  const requiredItems = [
    { label: "Groom's Name", ok: Boolean(draft.couple_details.groom_full_name || draft.couple_details.groom_display_name) },
    { label: "Bride's Name", ok: Boolean(draft.couple_details.bride_full_name || draft.couple_details.bride_display_name) },
    { label: "Wedding Date", ok: Boolean(draft.wedding_date || cs.reception_date) },
    { label: "Wedding Time", ok: Boolean(cs.reception_time || draft.events[0]?.start_time) },
    { label: "Reception Address", ok: Boolean(cs.venue_address || draft.events[0]?.address || draft.events[0]?.venue_name) },
  ];
  const optionalItems = [
    { label: "Map", ok: Boolean(cs.show_map && (cs.venue_address || cs.map_override)) },
    { label: "Groom's Family Info", ok: Boolean(draft.family_details.groom_father_name || draft.family_details.groom_mother_name) },
    { label: "Bride's Family Info", ok: Boolean(draft.family_details.bride_father_name || draft.family_details.bride_mother_name) },
    { label: "Photo Gallery", ok: draft.photos.length > 0 },
  ];
  const all = [...requiredItems, ...optionalItems];
  const completedCount = all.filter((i) => i.ok).length;
  const pct = Math.round((completedCount / all.length) * 100);

  return (
    <Modal open={open} onClose={onClose} title="Review Your Details" size="md">
      <div className="space-y-4">
        <div className="text-center space-y-1">
          <div className="text-xs text-charcoal/70">{completedCount}/9 items completed</div>
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border-4 border-forest font-serif text-xl font-bold text-forest">
            {pct}%
          </div>
        </div>

        <div className="space-y-1.5 text-xs">
          <p className="font-semibold uppercase tracking-wider text-charcoal/60">Required</p>
          {requiredItems.map((it) => (
            <div key={it.label} className="flex items-center gap-2">
              <span className={`flex h-4 w-4 items-center justify-center rounded-full ${it.ok ? "bg-forest text-ivory" : "border border-charcoal/30"}`}>
                {it.ok && <Check className="h-3 w-3" />}
              </span>
              <span className={it.ok ? "text-forest font-medium" : "text-charcoal/65"}>{it.label}</span>
            </div>
          ))}
        </div>

        <div className="space-y-1.5 text-xs">
          <p className="font-semibold uppercase tracking-wider text-charcoal/60">Optional</p>
          {optionalItems.map((it) => (
            <div key={it.label} className="flex items-center gap-2">
              <span className={`flex h-4 w-4 items-center justify-center rounded-full ${it.ok ? "bg-sage text-forest" : "border border-charcoal/30"}`}>
                {it.ok && <Check className="h-3 w-3" />}
              </span>
              <span className={it.ok ? "text-forest" : "text-charcoal/65"}>{it.label}</span>
            </div>
          ))}
        </div>

        {isGuestDeviceOnly && (
          <div className="rounded-xl border border-blue-200 bg-blue-50 p-3 text-xs text-blue-900">
            Your invitation is currently saved on this device only. You'll be asked to log in when publishing so you can access it from anywhere and prevent data loss.
          </div>
        )}

        <div className="flex justify-between pt-2">
          <Button variant="outline" onClick={onClose}>Go Back</Button>
          <Button variant="secondary" onClick={onPublishAnyway}>Publish Anyway</Button>
        </div>
      </div>
    </Modal>
  );
};

/* ---------------- 8. Published Trial & Share Modal ---------------- */
export const PublishedShareModal: React.FC<{
  open: boolean;
  onClose: () => void;
  invitation: InvitationData;
  onCustomizeSlug: (slug: string) => Promise<void>;
  onOpenPayment: () => void;
  onNavigateGuests: () => void;
}> = ({ open, onClose, invitation, onCustomizeSlug, onOpenPayment, onNavigateGuests }) => {
  const { pushToast } = useUiStore();
  const [editingSlug, setEditingSlug] = useState(false);
  const [slugInput, setSlugInput] = useState(invitation.slug);
  const shareUrl = `${window.location.origin}/i/${invitation.slug}`;

  return (
    <Modal open={open} onClose={onClose} title={invitation.is_trial ? "Invitation Published (Free Trial)" : "Share Your Invitation"} size="md">
      <div className="space-y-4">
        {invitation.is_trial && !invitation.is_paid && (
          <div className="flex justify-center">
            <Badge variant="sage">
              {invitation.trial_guest_limit ?? 20} free guests ({invitation.trial_views_used ?? 0} used) + 3 day trial
            </Badge>
          </div>
        )}

        <div className="rounded-xl border border-gold/30 bg-ivory-warm p-3 text-center space-y-1">
          <p className="text-xs text-charcoal/70">Share this link so guests can view your invitation:</p>
          <p className="text-sm font-semibold text-forest break-all">{shareUrl}</p>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              navigator.clipboard.writeText(shareUrl);
              pushToast("Invitation link copied!", "success");
            }}
          >
            <Share2 className="h-3.5 w-3.5" /> Share Link
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => apiDownload(`/invitations/${invitation.id}/qr`, `${invitation.slug}-qr.png`)}
          >
            <QrCode className="h-3.5 w-3.5" /> QR Code
          </Button>
        </div>

        <div className="divide-y divide-gold/20 rounded-xl border border-gold/25 bg-white text-sm">
          <button type="button" onClick={() => window.open(`/i/${invitation.slug}`, "_blank")} className="flex w-full items-center justify-between px-4 py-3 hover:bg-ivory-warm">
            <span>View Invitation</span>
            <ExternalLink className="h-4 w-4 text-forest" />
          </button>

          <div className="px-4 py-3 space-y-2">
            <button type="button" onClick={() => setEditingSlug(!editingSlug)} className="flex w-full items-center justify-between">
              <span>Customize link</span>
              <span className="text-xs text-forest">/i/{invitation.slug}</span>
            </button>
            {editingSlug && (
              <div className="space-y-2 pt-1">
                <Input value={slugInput} onChange={(e) => setSlugInput(e.target.value)} />
                <div className="flex gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      const b = invitation.couple_details.bride_display_name || "bride";
                      const g = invitation.couple_details.groom_display_name || "groom";
                      setSlugInput(`${g.toLowerCase()}-and-${b.toLowerCase()}`.replace(/[^a-z0-9-]/g, ""));
                    }}
                  >
                    Generate from couple names
                  </Button>
                  <Button size="sm" onClick={() => onCustomizeSlug(slugInput)}>Save</Button>
                </div>
              </div>
            )}
          </div>

          {!invitation.is_paid && (
            <button type="button" onClick={() => { onClose(); onOpenPayment(); }} className="flex w-full items-center justify-between px-4 py-3 text-left hover:bg-ivory-warm">
              <div>
                <div className="font-medium text-forest">Payment & Lifetime Unlock</div>
                <div className="text-xs text-charcoal/65">Includes unlimited guests, PNG image & MP4 video downloads</div>
              </div>
              <CreditCard className="h-4 w-4 text-gold-deep" />
            </button>
          )}

          <button type="button" onClick={() => { onClose(); onNavigateGuests(); }} className="flex w-full items-center justify-between px-4 py-3 text-left hover:bg-ivory-warm">
            <div>
              <div className="font-medium text-forest">Invite Guests (Personalized Links)</div>
              <div className="text-xs text-charcoal/65">Create a personalized name and link for each guest</div>
            </div>
            <Users className="h-4 w-4 text-forest" />
          </button>
        </div>
      </div>
    </Modal>
  );
};
