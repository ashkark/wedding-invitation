import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BarChart3,
  Users,
  Layers,
  Film,
  CreditCard,
  FileText,
  ShieldCheck,
  Download,
  Upload,
} from "lucide-react";
import { apiDownload, apiRequest } from "@/services/apiClient";
import { useUiStore } from "@/stores/uiStore";
import { formatMoneyMinor } from "@/utils/i18n";
import { Badge, Button, Card, Input, Select } from "@/components/ui/DesignSystem";

const PRODUCTION_STATUSES = [
  "new_order", "payment_pending", "payment_confirmed", "requirements_review",
  "awaiting_customer_info", "in_production", "internal_review",
  "customer_preview_ready", "revision_requested", "final_approved",
  "delivered", "completed", "cancelled", "refunded",
];

export const AdminDashboardPage: React.FC = () => {
  const [section, setSection] = useState("overview");
  const qc = useQueryClient();
  const { pushToast } = useUiStore();

  const [newCouponCode, setNewCouponCode] = useState("");
  const [newCouponPct, setNewCouponPct] = useState(15);

  const { data: dashRes } = useQuery({ queryKey: ["admin-dashboard"], queryFn: () => apiRequest<any>("/admin/dashboard") });
  const { data: tplRes } = useQuery({ queryKey: ["admin-templates"], enabled: section === "templates", queryFn: () => apiRequest<any[]>("/admin/templates") });
  const { data: voRes } = useQuery({ queryKey: ["admin-video-orders"], enabled: section === "video_orders", queryFn: () => apiRequest<any[]>("/admin/video-orders") });
  const { data: custRes } = useQuery({ queryKey: ["admin-customers"], enabled: section === "customers", queryFn: () => apiRequest<any[]>("/admin/customers") });
  const { data: payRes } = useQuery({ queryKey: ["admin-payments"], enabled: section === "payments", queryFn: () => apiRequest<any[]>("/admin/payments") });
  const { data: couponRes } = useQuery({ queryKey: ["admin-coupons"], enabled: section === "payments", queryFn: () => apiRequest<any[]>("/admin/coupons") });
  const { data: auditRes } = useQuery({ queryKey: ["admin-audits"], enabled: section === "audit", queryFn: () => apiRequest<any[]>("/admin/audit-logs") });
  const { data: ticketsRes } = useQuery({ queryKey: ["admin-tickets"], enabled: section === "support", queryFn: () => apiRequest<any[]>("/admin/support/tickets") });

  const updateOrderStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      apiRequest(`/admin/video-orders/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status, comment: `Admin moved order to ${status}` }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-video-orders"] });
      pushToast("Video order status updated!", "success");
    },
  });

  const handleDeliverVideo = async (orderId: string, file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("delivery_type", "final");
    fd.append("delivery_message", "Delivered from Pranaya Admin Studio!");
    await apiRequest(`/admin/video-orders/${orderId}/deliveries`, { method: "POST", body: fd });
    qc.invalidateQueries({ queryKey: ["admin-video-orders"] });
    pushToast("Final video delivered and customer notified!", "success");
  };

  const kpis = dashRes?.data?.kpis || {};
  const revenueSeries = dashRes?.data?.monthly_revenue || [];

  const nav = [
    { id: "overview", label: "Dashboard & Reports", icon: BarChart3 },
    { id: "video_orders", label: "Video Orders & Studio", icon: Film },
    { id: "templates", label: "Templates & Assets", icon: Layers },
    { id: "customers", label: "Customers", icon: Users },
    { id: "payments", label: "Payments & Coupons", icon: CreditCard },
    { id: "support", label: "Support Tickets", icon: FileText },
    { id: "audit", label: "RBAC & Audit Logs", icon: ShieldCheck },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <Badge variant="forest">RBAC Protected Studio Operations</Badge>
          <h1 className="mt-1 font-serif text-4xl font-semibold text-forest">Pranaya Admin Console</h1>
        </div>
        <Button variant="outline" size="sm" onClick={() => apiDownload("/admin/reports/revenue?format=csv", "revenue-report.csv")}>
          <Download className="h-4 w-4" /> Export Revenue CSV
        </Button>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        <aside className="lg:col-span-3">
          <Card className="p-3 space-y-1">
            {nav.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={`flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                    section === item.id ? "bg-forest text-ivory" : "text-charcoal/80 hover:bg-forest/5"
                  }`}
                >
                  <Icon className="h-4 w-4" /> {item.label}
                </button>
              );
            })}
          </Card>
        </aside>

        <div className="lg:col-span-9 space-y-6">
          {section === "overview" && (
            <>
              <div className="grid gap-4 sm:grid-cols-4">
                {[
                  ["Total Revenue", formatMoneyMinor(kpis.total_revenue_minor || 0)],
                  ["Registered Users", kpis.total_registered_users || 0],
                  ["Published Invites", `${kpis.published_invitations || 0} / ${kpis.total_invitations || 0}`],
                  ["Active Templates", kpis.total_templates || 0],
                  ["Video Orders", kpis.video_orders || 0],
                  ["Pending Production", kpis.pending_video_orders || 0],
                  ["Completed Videos", kpis.completed_videos || 0],
                  ["Failed Payments", kpis.failed_payments || 0],
                ].map(([label, val]) => (
                  <Card key={String(label)} className="p-4">
                    <div className="font-serif text-2xl font-bold text-forest">{val}</div>
                    <div className="text-xs text-charcoal/70">{label}</div>
                  </Card>
                ))}
              </div>

              <Card className="space-y-4">
                <h2 className="font-serif text-2xl font-semibold text-forest">Monthly Revenue Trend</h2>
                {revenueSeries.length === 0 ? (
                  <p className="text-sm text-charcoal/65">No paid orders recorded yet.</p>
                ) : (
                  <div className="space-y-2">
                    {revenueSeries.map((row: any) => (
                      <div key={row.month} className="flex items-center gap-3 text-xs">
                        <span className="w-20 font-mono">{row.month}</span>
                        <div className="flex-1 rounded-full bg-ivory-warm h-4 overflow-hidden">
                          <div className="h-full bg-forest" style={{ width: `${Math.min(100, Math.max(12, row.revenue_minor / 5000))}%` }} />
                        </div>
                        <span className="font-semibold text-forest">{formatMoneyMinor(row.revenue_minor)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </>
          )}

          {section === "video_orders" && (
            <div className="space-y-4">
              <h2 className="font-serif text-3xl font-semibold text-forest">14-Stage Video Production Queue</h2>
              {(voRes?.data || []).map((vo: any) => (
                <Card key={vo.id} className="space-y-3">
                  <div className="flex flex-wrap justify-between items-center gap-3">
                    <div>
                      <span className="text-xs font-mono text-gold-deep">{vo.order_number}</span>
                      <h3 className="font-serif text-2xl font-semibold text-forest">{vo.video_title} — {vo.couple}</h3>
                      <p className="text-xs text-charcoal/70">{vo.customer_email} · {vo.customer_whatsapp} · {vo.photo_count} photos uploaded</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Select
                        value={vo.status}
                        onChange={(e) => updateOrderStatus.mutate({ id: vo.id, status: e.target.value })}
                      >
                        {PRODUCTION_STATUSES.map((st) => (
                          <option key={st} value={st}>{st.replaceAll("_", " ")}</option>
                        ))}
                      </Select>
                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-forest px-3.5 py-2 text-xs font-medium text-ivory">
                        <Upload className="h-3.5 w-3.5" /> Deliver Final
                        <input
                          type="file"
                          accept="video/mp4"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleDeliverVideo(vo.id, f);
                          }}
                        />
                      </label>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}

          {section === "templates" && (
            <Card className="space-y-4">
              <h2 className="font-serif text-2xl font-semibold text-forest">Template Catalog ({(tplRes?.data || []).length})</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-gold/25 text-charcoal/60 uppercase">
                      <th className="py-2">Code</th>
                      <th>Name</th>
                      <th>Category</th>
                      <th>Region / State</th>
                      <th>Status</th>
                      <th>Toggle</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(tplRes?.data || []).slice(0, 40).map((t: any) => (
                      <tr key={t.id} className="border-b border-gold/15">
                        <td className="py-2.5 font-mono">{t.code}</td>
                        <td className="font-semibold text-forest">{t.name}</td>
                        <td>{t.category_name}</td>
                        <td>{t.state || t.country}</td>
                        <td><Badge variant={t.is_active ? "forest" : "neutral"}>{t.is_active ? "Active" : "Hidden"}</Badge></td>
                        <td>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={async () => {
                              await apiRequest(`/admin/templates/${t.id}`, {
                                method: "PUT",
                                body: JSON.stringify({ is_active: !t.is_active }),
                              });
                              qc.invalidateQueries({ queryKey: ["admin-templates"] });
                            }}
                          >
                            {t.is_active ? "Deactivate" : "Activate"}
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          {section === "customers" && (
            <Card className="space-y-4">
              <h2 className="font-serif text-2xl font-semibold text-forest">Customer Directory</h2>
              {(custRes?.data || []).map((c: any) => (
                <div key={c.id} className="flex items-center justify-between border-b border-gold/15 py-2.5 text-sm">
                  <div>
                    <div className="font-semibold text-forest">{c.full_name}</div>
                    <div className="text-xs text-charcoal/65">{c.email} · {c.phone || "No phone"}</div>
                  </div>
                  <Button
                    size="sm"
                    variant={c.is_suspended ? "primary" : "outline"}
                    onClick={async () => {
                      await apiRequest(`/admin/customers/${c.id}/status?is_suspended=${!c.is_suspended}`, { method: "PATCH" });
                      qc.invalidateQueries({ queryKey: ["admin-customers"] });
                    }}
                  >
                    {c.is_suspended ? "Reactivate" : "Suspend"}
                  </Button>
                </div>
              ))}
            </Card>
          )}

          {section === "payments" && (
            <div className="space-y-6">
              <Card className="space-y-4">
                <h2 className="font-serif text-2xl font-semibold text-forest">Coupons</h2>
                <div className="flex flex-wrap gap-3 items-end">
                  <Input label="Coupon Code" value={newCouponCode} onChange={(e) => setNewCouponCode(e.target.value.toUpperCase())} />
                  <Input label="Discount %" type="number" value={newCouponPct} onChange={(e) => setNewCouponPct(Number(e.target.value))} />
                  <Button
                    disabled={!newCouponCode}
                    onClick={async () => {
                      await apiRequest("/admin/coupons", {
                        method: "POST",
                        body: JSON.stringify({ code: newCouponCode, discount_type: "percentage", discount_value: newCouponPct }),
                      });
                      setNewCouponCode("");
                      qc.invalidateQueries({ queryKey: ["admin-coupons"] });
                      pushToast("Coupon created!", "success");
                    }}
                  >
                    Add Coupon
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(couponRes?.data || []).map((c: any) => (
                    <Badge key={c.id} variant="gold">{c.code} ({c.discount_value}{c.discount_type === "percentage" ? "%" : " minor"})</Badge>
                  ))}
                </div>
              </Card>

              <Card className="space-y-3">
                <h2 className="font-serif text-2xl font-semibold text-forest">Payment Orders</h2>
                {(payRes?.data || []).map((p: any) => (
                  <div key={p.id} className="flex justify-between items-center border-b border-gold/15 py-2.5 text-sm">
                    <div>
                      <strong className="text-forest">{p.order_reference}</strong>
                      <div className="text-xs text-charcoal/65">{p.entity_type} · {p.gateway_order_id || "Free"}</div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span>{formatMoneyMinor(p.total_minor, p.currency)}</span>
                      <Badge variant={p.status === "paid" ? "forest" : "gold"}>{p.status}</Badge>
                    </div>
                  </div>
                ))}
              </Card>
            </div>
          )}

          {section === "support" && (
            <Card className="space-y-4">
              <h2 className="font-serif text-2xl font-semibold text-forest">Support Queue</h2>
              {(ticketsRes?.data || []).map((t: any) => (
                <div key={t.id} className="rounded-xl border border-gold/25 p-3 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <strong className="text-forest">{t.ticket_number} — {t.subject}</strong>
                    <Badge>{t.status}</Badge>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={async () => {
                      await apiRequest(`/admin/support/tickets/${t.id}/reply?message_body=Our+concierge+team+has+resolved+your+request.`, { method: "POST" });
                      qc.invalidateQueries({ queryKey: ["admin-tickets"] });
                    }}
                  >
                    Send Resolution Reply
                  </Button>
                </div>
              ))}
            </Card>
          )}

          {section === "audit" && (
            <Card className="space-y-3">
              <h2 className="font-serif text-2xl font-semibold text-forest">Immutable Audit Logs</h2>
              {(auditRes?.data || []).map((a: any) => (
                <div key={a.id} className="flex justify-between border-b border-gold/15 py-2 text-xs">
                  <div>
                    <strong className="text-forest">{a.action}</strong> on <code>{a.entity_type}</code>
                    <span className="text-charcoal/65"> by {a.actor_email}</span>
                  </div>
                  <span className="text-charcoal/60">{new Date(a.created_at).toLocaleString()}</span>
                </div>
              ))}
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};
