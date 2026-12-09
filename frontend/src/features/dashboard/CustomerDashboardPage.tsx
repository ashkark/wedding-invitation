import React, { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  LayoutDashboard,
  MailCheck,
  Video,
  Heart,
  CreditCard,
  Bell,
  User,
  LifeBuoy,
  Edit3,
  Users,
  Copy,
  Download,
  Trash2,
  ExternalLink,
  Share2,
  CloudUpload,
  Clock,
  Sparkles,
} from "lucide-react";
import { apiRequest } from "@/services/apiClient";
import { useAuthStore } from "@/stores/authStore";
import { useLocalDraftStore } from "@/stores/localDraftStore";
import { useUiStore } from "@/stores/uiStore";
import { formatMoneyMinor } from "@/utils/i18n";
import { ContextualAuthModal } from "@/components/auth/ContextualAuthModal";
import { Badge, Button, Card, ConfirmDialog, Input, Textarea } from "@/components/ui/DesignSystem";
import { TemplatePreviewButton, TemplateQuickViewTrigger } from "@/features/templates/demo/TemplateDemo";

export const CustomerDashboardPage: React.FC<{ initialTab?: string }> = ({ initialTab = "overview" }) => {
  const [tab, setTab] = useState(initialTab);
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { user, accessToken, clearSession, setUser } = useAuthStore();
  const { drafts, upsertDraft, deleteDraft } = useLocalDraftStore();
  const { currency, pushToast } = useUiStore();

  const [authOpen, setAuthOpen] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [ticketSubject, setTicketSubject] = useState("");
  const [ticketMsg, setTicketMsg] = useState("");
  const [profileName, setProfileName] = useState(user?.full_name || "");
  const [profilePhone, setProfilePhone] = useState(user?.phone || "");

  const { data: invitesRes } = useQuery({ queryKey: ["my-invitations"], enabled: Boolean(accessToken), queryFn: () => apiRequest<any[]>("/invitations") });
  const { data: videosRes } = useQuery({ queryKey: ["my-video-orders"], enabled: Boolean(accessToken), queryFn: () => apiRequest<any[]>("/video-orders") });
  const { data: wishlistRes } = useQuery({ queryKey: ["my-wishlist"], enabled: Boolean(accessToken), queryFn: () => apiRequest<any[]>("/wishlist") });
  const { data: paymentsRes } = useQuery({ queryKey: ["my-payments"], enabled: Boolean(accessToken), queryFn: () => apiRequest<any[]>("/payments/history") });
  const { data: notesRes } = useQuery({ queryKey: ["my-notifications"], enabled: Boolean(accessToken), queryFn: () => apiRequest<any[]>("/notifications") });
  const { data: ticketsRes } = useQuery({ queryKey: ["my-tickets"], enabled: Boolean(accessToken), queryFn: () => apiRequest<any[]>("/support/tickets") });

  const localInvites = useMemo(() => {
    return Object.values(drafts || {}).map((d) => ({
      id: d.id,
      slug: d.slug,
      title: d.title || `${d.couple_details.bride_full_name || "Bride"} & ${d.couple_details.groom_full_name || "Groom"}`,
      bride_name: d.couple_details.bride_display_name || d.couple_details.bride_full_name || "Bride",
      groom_name: d.couple_details.groom_display_name || d.couple_details.groom_full_name || "Groom",
      template_slug: d.template?.slug || "",
      template_thumbnail: d.template?.thumbnail_url || "",
      status: d.status || "local_draft",
      is_local: true,
      is_paid: false,
      is_trial: false,
      guest_count: 0,
      confirmed_rsvps: 0,
      rawDraft: d,
    }));
  }, [drafts]);

  const cloudInvites = invitesRes?.data || [];
  const invites = accessToken ? [...cloudInvites, ...localInvites] : localInvites;
  const videoOrders = videosRes?.data || [];
  const totalGuests = invites.reduce((acc, i) => acc + (i.guest_count || 0), 0);
  const confirmedGuests = invites.reduce((acc, i) => acc + (i.confirmed_rsvps || 0), 0);
  const publishedCount = invites.filter((i) => i.status === "published").length;

  const getTrialDaysLeft = (inv: any) => {
    if (!inv.trial_expires_at) return 3;
    const ms = new Date(inv.trial_expires_at).getTime() - Date.now();
    return Math.max(0, Math.ceil(ms / 86400000));
  };

  const duplicateInvite = useMutation({
    mutationFn: (id: string) => apiRequest(`/invitations/${id}/duplicate`, { method: "POST" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["my-invitations"] });
      pushToast("Invitation duplicated!", "success");
    },
  });

  const archiveInvite = useMutation({
    mutationFn: (id: string) => apiRequest(`/invitations/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["my-invitations"] });
      pushToast("Invitation archived.", "info");
    },
  });

  const createTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest("/support/tickets", {
      method: "POST",
      body: JSON.stringify({ subject: ticketSubject, message_body: ticketMsg }),
    });
    setTicketSubject("");
    setTicketMsg("");
    qc.invalidateQueries({ queryKey: ["my-tickets"] });
    pushToast("Support ticket opened!", "success");
  };

  const navItems = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "invitations", label: "My Invitations", icon: MailCheck },
    { id: "videos", label: "My Wedding Videos", icon: Video },
    { id: "wishlist", label: "Wishlist", icon: Heart },
    { id: "payments", label: "Payments & Orders", icon: CreditCard },
    { id: "notifications", label: "Notifications", icon: Bell },
    { id: "profile", label: "Profile & Privacy", icon: User },
    { id: "support", label: "Support", icon: LifeBuoy },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="grid gap-8 lg:grid-cols-12">
        <aside className="lg:col-span-3 space-y-2">
          <Card className="p-4 space-y-1">
            <div className="pb-3 mb-2 border-b border-gold/20">
              <div className="font-serif text-xl font-semibold text-forest">
                {user?.full_name || "Guest Studio Session"}
              </div>
              <div className="text-xs text-charcoal/65 truncate">
                {user?.email || "Auto-saving locally on this device"}
              </div>
              {!user && (
                <Button size="sm" className="mt-2 w-full" onClick={() => setAuthOpen(true)}>
                  Log In to Sync Permanently
                </Button>
              )}
            </div>
            {navItems.map((n) => {
              const Icon = n.icon;
              return (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => setTab(n.id)}
                  className={`flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                    tab === n.id ? "bg-forest text-ivory" : "text-charcoal/80 hover:bg-forest/5"
                  }`}
                >
                  <Icon className="h-4 w-4" /> {n.label}
                </button>
              );
            })}
          </Card>
        </aside>

        <div className="lg:col-span-9 space-y-6">
          {/* Guest-First Local Device Protection Banner */}
          {!user && (
            <div className="flex flex-col gap-3 rounded-2xl border border-blue-200 bg-blue-50/90 p-5 text-blue-950 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <CloudUpload className="mt-0.5 h-5 w-5 shrink-0 text-blue-700" />
                <div>
                  <h2 className="font-serif text-lg font-semibold text-blue-950">
                    Log in to protect your invitation
                  </h2>
                  <p className="text-xs text-blue-900/80">
                    Your wedding invitation drafts are saved in this browser. Sign in with Google, Facebook, Email OTP, or Mobile Number to save permanently, publish live URLs, and manage RSVPs from any device.
                  </p>
                </div>
              </div>
              <Button size="sm" onClick={() => setAuthOpen(true)}>
                Log In Now
              </Button>
            </div>
          )}

          {tab === "overview" && (
            <>
              <div className="flex items-center justify-between">
                <h1 className="font-serif text-4xl font-semibold text-forest">Customer Studio Overview</h1>
                <Link to="/templates"><Button size="sm">New Invitation</Button></Link>
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                {[
                  ["Total Invitations", invites.length],
                  ["Published Live", publishedCount],
                  ["Drafts", invites.length - publishedCount],
                  ["Total Guests Invited", totalGuests],
                  ["Confirmed RSVPs", confirmedGuests],
                  ["Video Orders", videoOrders.length],
                ].map(([label, val]) => (
                  <Card key={String(label)} className="p-5">
                    <div className="font-serif text-4xl font-bold text-forest">{val}</div>
                    <div className="text-xs text-charcoal/70 mt-1">{label}</div>
                  </Card>
                ))}
              </div>
            </>
          )}

          {(tab === "overview" || tab === "invitations") && (
            <div className="space-y-4">
              <h2 className="font-serif text-3xl font-semibold text-forest">My Invitations</h2>
              {invites.length === 0 ? (
                <Card className="text-center py-10 space-y-3">
                  <p className="text-sm text-charcoal/75">You haven't created a wedding invitation yet.</p>
                  <Link to="/templates"><Button size="sm">Choose a Template</Button></Link>
                </Card>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {invites.map((inv: any) => (
                    <Card key={inv.id} className="flex gap-4 p-4">
                      {inv.template_thumbnail && (
                        <img src={inv.template_thumbnail} alt={inv.title} className="h-32 w-24 shrink-0 rounded-xl object-cover border" />
                      )}
                      <div className="flex-1 space-y-2 min-w-0">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <Badge variant={inv.status === "published" ? "forest" : "gold"}>
                              {inv.is_local ? "Saved on device" : inv.is_trial ? "Free Trial" : inv.status}
                            </Badge>
                            {inv.is_trial && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-medium text-amber-800">
                                <Clock className="h-2.5 w-2.5" /> {getTrialDaysLeft(inv)}d left · {inv.trial_views_used || 0}/{inv.trial_guest_limit || 20} views
                              </span>
                            )}
                          </div>
                          {!inv.is_local && (
                            <span className="text-[11px] text-charcoal/60">{inv.guest_count} guests</span>
                          )}
                        </div>
                        <h3 className="font-serif text-xl font-semibold text-forest truncate">{inv.title}</h3>
                        <p className="text-xs text-charcoal/70">{inv.bride_name} & {inv.groom_name}</p>
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          <Link to={`/edit/${inv.id}${inv.template_slug ? `?template=${inv.template_slug}` : ""}`}>
                            <Button size="sm"><Edit3 className="h-3 w-3" /> Edit</Button>
                          </Link>
                          {!inv.is_local && (
                            <Link to={`/dashboard/invitations/${inv.id}/guests`}>
                              <Button variant="outline" size="sm"><Users className="h-3 w-3" /> Guests</Button>
                            </Link>
                          )}
                          {inv.status === "published" && (
                            <>
                              <Button variant="ghost" size="sm" onClick={() => window.open(`/i/${inv.slug}`, "_blank")} title="Open Live Link">
                                <ExternalLink className="h-3 w-3" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                title="Share Link"
                                onClick={() => {
                                  const url = `${window.location.origin}/i/${inv.slug}`;
                                  navigator.clipboard?.writeText(url).catch(() => {});
                                  pushToast(`Copied share link: /i/${inv.slug}`, "success");
                                }}
                              >
                                <Share2 className="h-3 w-3" />
                              </Button>
                            </>
                          )}
                          {!inv.is_paid && (
                            <Link to={`/edit/${inv.id}${inv.template_slug ? `?template=${inv.template_slug}` : ""}`}>
                              <Button variant="secondary" size="sm">
                                <Sparkles className="h-3 w-3" /> Upgrade
                              </Button>
                            </Link>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            title="Duplicate"
                            onClick={() => {
                              if (inv.is_local && inv.rawDraft) {
                                const copyId = `local-${Date.now()}`;
                                upsertDraft({ ...inv.rawDraft, id: copyId, title: `${inv.title} Copy` });
                                pushToast("Local draft duplicated!", "success");
                              } else {
                                duplicateInvite.mutate(inv.id);
                              }
                            }}
                          >
                            <Copy className="h-3 w-3" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            title="Delete"
                            onClick={() => setDeleteTargetId(inv.id)}
                          >
                            <Trash2 className="h-3 w-3 text-red-600" />
                          </Button>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === "videos" && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h2 className="font-serif text-3xl font-semibold text-forest">My Wedding Video Orders</h2>
                <Link to="/videos"><Button size="sm">Order New Video</Button></Link>
              </div>
              {videoOrders.map((vo: any) => (
                <Card key={vo.id} className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-xs font-mono text-gold-deep">{vo.order_number}</span>
                      <h3 className="font-serif text-2xl font-semibold text-forest">{vo.video_template?.title}</h3>
                    </div>
                    <div className="flex gap-2">
                      <Badge variant="forest">{vo.status.replaceAll("_", " ")}</Badge>
                      <Badge variant="gold">{vo.payment_status}</Badge>
                    </div>
                  </div>
                  <p className="text-xs text-charcoal/75">
                    Couple: {vo.details?.bride_name} & {vo.details?.groom_name} · Package: {vo.package_name}
                  </p>
                  {vo.deliveries?.length > 0 && (
                    <div className="rounded-xl bg-sage-soft/40 p-3 space-y-2">
                      <p className="text-xs font-semibold text-forest">Studio Deliveries</p>
                      {vo.deliveries.map((d: any) => (
                        <div key={d.id} className="flex items-center justify-between text-xs">
                          <span>{d.delivery_type.toUpperCase()} — {d.delivery_message}</span>
                          <a href={d.download_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-forest hover:underline">
                            <Download className="h-3.5 w-3.5" /> Secure Download
                          </a>
                        </div>
                      ))}
                    </div>
                  )}
                  {vo.status === "customer_preview_ready" && (
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        onClick={async () => {
                          await apiRequest(`/video-orders/${vo.id}/revisions`, {
                            method: "POST",
                            body: JSON.stringify({ action: "approve_final" }),
                          });
                          qc.invalidateQueries({ queryKey: ["my-video-orders"] });
                          pushToast("Final preview approved!", "success");
                        }}
                      >
                        Approve Preview
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={async () => {
                          await apiRequest(`/video-orders/${vo.id}/revisions`, {
                            method: "POST",
                            body: JSON.stringify({ action: "request_revision", feedback_text: "Please adjust music fade and opening title timing." }),
                          });
                          qc.invalidateQueries({ queryKey: ["my-video-orders"] });
                          pushToast("Revision requested.", "info");
                        }}
                      >
                        Request Revision
                      </Button>
                    </div>
                  )}
                </Card>
              ))}
            </div>
          )}

          {tab === "wishlist" && (
            <div className="grid gap-4 sm:grid-cols-3">
              {(wishlistRes?.data || []).map((t: any) => (
                <Card key={t.id} className="p-3 space-y-2">
                  <TemplateQuickViewTrigger slug={t.slug} name={t.name} className="block w-full">
                    <img src={t.thumbnail_url} alt={t.name} className="h-44 w-full rounded-lg object-cover" />
                  </TemplateQuickViewTrigger>
                  <div className="font-serif text-lg font-semibold text-forest">{t.name}</div>
                  <div className="flex gap-2">
                    <TemplatePreviewButton slug={t.slug} name={t.name} variant="outline" className="flex-1" />
                    <TemplateQuickViewTrigger
                      slug={t.slug}
                      name={t.name}
                      className="inline-flex flex-1 items-center justify-center whitespace-nowrap rounded-full bg-forest px-3 py-1.5 text-xs font-semibold text-ivory hover:bg-forest/90"
                    >
                      View Template
                    </TemplateQuickViewTrigger>
                  </div>
                </Card>
              ))}
            </div>
          )}

          {tab === "payments" && (
            <Card className="space-y-3">
              <h2 className="font-serif text-2xl font-semibold text-forest">Payment History</h2>
              {(paymentsRes?.data || []).map((p: any) => (
                <div key={p.id} className="flex justify-between border-b border-gold/15 py-2.5 text-sm">
                  <div>
                    <div className="font-semibold text-forest">{p.order_reference}</div>
                    <div className="text-xs text-charcoal/65">{p.entity_type} · {new Date(p.created_at).toLocaleDateString()}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold">{formatMoneyMinor(p.total_minor, p.currency, currency)}</div>
                    <Badge variant={p.status === "paid" ? "forest" : "gold"}>{p.status}</Badge>
                  </div>
                </div>
              ))}
            </Card>
          )}

          {tab === "notifications" && (
            <Card className="space-y-3">
              <div className="flex justify-between items-center">
                <h2 className="font-serif text-2xl font-semibold text-forest">Notifications</h2>
                <Button size="sm" variant="ghost" onClick={async () => { await apiRequest("/notifications/read-all", { method: "POST" }); qc.invalidateQueries({ queryKey: ["my-notifications"] }); }}>Mark All Read</Button>
              </div>
              {(notesRes?.data || []).map((n: any) => (
                <div key={n.id} className="rounded-xl border border-gold/20 p-3 text-sm">
                  <strong className="text-forest">{n.title}</strong>
                  <p className="text-xs text-charcoal/75">{n.body}</p>
                </div>
              ))}
            </Card>
          )}

          {tab === "profile" && (
            <Card className="space-y-5">
              <h2 className="font-serif text-2xl font-semibold text-forest">Profile & Data Privacy (DPDP)</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="Full Name" value={profileName} onChange={(e) => setProfileName(e.target.value)} />
                <Input label="Phone" value={profilePhone} onChange={(e) => setProfilePhone(e.target.value)} />
              </div>
              <Button
                onClick={async () => {
                  const res = await apiRequest<any>("/auth/me", {
                    method: "PUT",
                    body: JSON.stringify({ full_name: profileName, phone: profilePhone }),
                  });
                  setUser(res.data);
                  pushToast("Profile saved.", "success");
                }}
              >
                Save Profile
              </Button>
              <div className="border-t border-gold/20 pt-4 flex flex-wrap gap-3">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={async () => {
                    const res = await apiRequest<any>("/auth/me/export");
                    const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: "application/json" });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement("a");
                    a.href = url;
                    a.download = "my-pranaya-data.json";
                    a.click();
                  }}
                >
                  Export Personal Data (JSON)
                </Button>
                <Button variant="danger" size="sm" onClick={() => setDeleteConfirmOpen(true)}>
                  Delete My Account
                </Button>
              </div>
            </Card>
          )}

          {tab === "support" && (
            <div className="space-y-6">
              <Card className="space-y-4">
                <h2 className="font-serif text-2xl font-semibold text-forest">Open Support Ticket</h2>
                <form onSubmit={createTicket} className="space-y-3">
                  <Input label="Subject" required value={ticketSubject} onChange={(e) => setTicketSubject(e.target.value)} />
                  <Textarea label="Message" rows={3} required value={ticketMsg} onChange={(e) => setTicketMsg(e.target.value)} />
                  <Button type="submit">Submit Ticket</Button>
                </form>
              </Card>
              {(ticketsRes?.data || []).map((t: any) => (
                <Card key={t.id} className="space-y-2">
                  <div className="flex justify-between">
                    <strong className="text-forest">{t.ticket_number}: {t.subject}</strong>
                    <Badge>{t.status}</Badge>
                  </div>
                  {t.messages.map((m: any) => (
                    <div key={m.id} className="text-xs rounded-lg bg-ivory-warm p-2.5">
                      <strong>{m.is_staff_reply ? "Pranaya Support:" : "You:"}</strong> {m.message_body}
                    </div>
                  ))}
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTargetId)}
        title="Confirm Deletion"
        message="Are you sure you want to delete this wedding invitation? This action cannot be undone."
        confirmLabel="Confirm"
        onCancel={() => setDeleteTargetId(null)}
        onConfirm={() => {
          if (deleteTargetId) {
            if (deleteTargetId.startsWith("local-") || !accessToken) {
              deleteDraft(deleteTargetId);
              pushToast("Local draft deleted.", "info");
            } else {
              archiveInvite.mutate(deleteTargetId);
            }
          }
          setDeleteTargetId(null);
        }}
      />

      <ConfirmDialog
        open={deleteConfirmOpen}
        title="Delete Account Permanently?"
        message="This removes your personal profile and revokes all active sessions."
        confirmLabel="Yes, Delete Account"
        onCancel={() => setDeleteConfirmOpen(false)}
        onConfirm={async () => {
          await apiRequest("/auth/me", { method: "DELETE" });
          clearSession();
          navigate("/");
        }}
      />

      <ContextualAuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        contextMode="login"
        onAuthenticated={() => qc.invalidateQueries({ queryKey: ["my-invitations"] })}
      />
    </div>
  );
};
