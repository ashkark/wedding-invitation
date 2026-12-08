import React, { useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { UserPlus, Upload, Download, Copy, EyeOff, Trash2, Users } from "lucide-react";
import { apiDownload, apiRequest } from "@/services/apiClient";
import { useUiStore } from "@/stores/uiStore";
import { Badge, Button, Card, Input, Select } from "@/components/ui/DesignSystem";

export const GuestManagerPage: React.FC = () => {
  const { id } = useParams();
  const qc = useQueryClient();
  const { pushToast } = useUiStore();

  const [q, setQ] = useState("");
  const [catFilter, setCatFilter] = useState("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [category, setCategory] = useState("friends");
  const [maxParty, setMaxParty] = useState(2);
  const [groupName, setGroupName] = useState("");

  const { data: guestsRes } = useQuery({
    queryKey: ["guests-list", id, q, catFilter],
    queryFn: () =>
      apiRequest<any[]>(`/invitations/${id}/guests?q=${encodeURIComponent(q)}&category=${encodeURIComponent(catFilter)}`),
  });

  const { data: analyticsRes } = useQuery({
    queryKey: ["guest-analytics", id],
    queryFn: () => apiRequest<any>(`/invitations/${id}/guest-analytics`),
  });

  const { data: groupsRes } = useQuery({
    queryKey: ["guest-groups", id],
    queryFn: () => apiRequest<any[]>(`/invitations/${id}/guest-groups`),
  });

  const { data: wishesRes } = useQuery({
    queryKey: ["invitation-wishes", id],
    queryFn: () => apiRequest<any[]>(`/invitations/${id}/wishes`),
  });

  const addGuestMutation = useMutation({
    mutationFn: () =>
      apiRequest(`/invitations/${id}/guests`, {
        method: "POST",
        body: JSON.stringify({
          full_name: fullName,
          email: email || null,
          phone: phone || null,
          category,
          max_party_size: maxParty,
        }),
      }),
    onSuccess: () => {
      setFullName("");
      setEmail("");
      setPhone("");
      qc.invalidateQueries({ queryKey: ["guests-list", id] });
      qc.invalidateQueries({ queryKey: ["guest-analytics", id] });
      pushToast("Guest added with personalized invitation link!", "success");
    },
    onError: (err: any) => pushToast(err.message || "Failed to add guest", "error"),
  });

  const createGroupMutation = useMutation({
    mutationFn: () =>
      apiRequest(`/invitations/${id}/guest-groups`, {
        method: "POST",
        body: JSON.stringify({ name: groupName, group_type: "family", enable_contributor_link: true }),
      }),
    onSuccess: () => {
      setGroupName("");
      qc.invalidateQueries({ queryKey: ["guest-groups", id] });
      pushToast("Family contributor group created!", "success");
    },
  });

  const handleCsvImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    const res = await apiRequest<any>(`/invitations/${id}/guests/import`, { method: "POST", body: fd });
    pushToast(`Imported ${res.data.imported} guests`, "success");
    qc.invalidateQueries({ queryKey: ["guests-list", id] });
    qc.invalidateQueries({ queryKey: ["guest-analytics", id] });
  };

  const analytics = analyticsRes?.data || {};
  const guests = guestsRes?.data || [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link to={`/builder/${id}`} className="text-xs text-forest hover:underline">← Back to Invitation Builder</Link>
          <h1 className="font-serif text-4xl font-semibold text-forest">Guest Management & RSVP Analytics</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-forest/30 px-4 py-2 text-xs font-medium text-forest hover:bg-forest/5">
            <Upload className="h-3.5 w-3.5" /> Import CSV
            <input type="file" accept=".csv" className="hidden" onChange={handleCsvImport} />
          </label>
          <Button variant="outline" size="sm" onClick={() => apiDownload(`/invitations/${id}/guests/export?format=csv`, "guests.csv")}>
            <Download className="h-3.5 w-3.5" /> CSV
          </Button>
          <Button variant="outline" size="sm" onClick={() => apiDownload(`/invitations/${id}/guests/export?format=xlsx`, "guests.xlsx")}>
            <Download className="h-3.5 w-3.5" /> Excel (.xlsx)
          </Button>
        </div>
      </div>

      {/* Analytics KPIs */}
      <div className="grid gap-4 grid-cols-2 md:grid-cols-6">
        {[
          ["Total Invited", analytics.total_invited ?? 0],
          ["Links Opened", analytics.total_opened ?? 0],
          ["Confirmed", analytics.confirmed ?? 0],
          ["Declined", analytics.declined ?? 0],
          ["Expected Guests", analytics.total_expected_attendees ?? 0],
          ["Response Rate", `${analytics.response_rate_percent ?? 0}%`],
        ].map(([label, val]) => (
          <Card key={String(label)} className="p-4 text-center">
            <div className="font-serif text-3xl font-bold text-forest">{val}</div>
            <div className="text-xs text-charcoal/70">{label}</div>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Add Guest & Groups */}
        <div className="lg:col-span-4 space-y-6">
          <Card className="space-y-3">
            <h2 className="font-serif text-2xl font-semibold text-forest flex items-center gap-2">
              <UserPlus className="h-5 w-5" /> Add Guest
            </h2>
            <Input label="Full Name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
            <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            <Input label="WhatsApp / Phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
            <div className="grid grid-cols-2 gap-2">
              <Select label="Category" value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="bride_family">Bride's Family</option>
                <option value="groom_family">Groom's Family</option>
                <option value="friends">Friends</option>
                <option value="relatives">Relatives</option>
                <option value="colleagues">Colleagues</option>
                <option value="vip">VIP</option>
              </Select>
              <Input label="Max Party Size" type="number" min={1} max={20} value={maxParty} onChange={(e) => setMaxParty(Number(e.target.value))} />
            </div>
            <Button className="w-full" disabled={!fullName} loading={addGuestMutation.isPending} onClick={() => addGuestMutation.mutate()}>
              Generate Personal Invite Link
            </Button>
          </Card>

          <Card className="space-y-3">
            <h3 className="font-serif text-2xl font-semibold text-forest flex items-center gap-2">
              <Users className="h-5 w-5" /> Family Contributor Links
            </h3>
            <div className="flex gap-2">
              <Input placeholder="e.g. Bride Uncle List" value={groupName} onChange={(e) => setGroupName(e.target.value)} />
              <Button size="sm" disabled={!groupName} onClick={() => createGroupMutation.mutate()}>Create</Button>
            </div>
            {(groupsRes?.data || []).map((grp: any) => (
              <div key={grp.id} className="rounded-lg border border-gold/25 p-2.5 text-xs flex items-center justify-between">
                <span className="font-medium text-forest">{grp.name}</span>
                {grp.contributor_url && (
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(grp.contributor_url);
                      pushToast("Contributor link copied!", "success");
                    }}
                    className="inline-flex items-center gap-1 text-gold-deep hover:underline"
                  >
                    <Copy className="h-3 w-3" /> Copy Link
                  </button>
                )}
              </div>
            ))}
          </Card>
        </div>

        {/* Guest Table & Wishes Moderation */}
        <div className="lg:col-span-8 space-y-6">
          <Card className="space-y-4">
            <div className="flex flex-wrap gap-3">
              <Input placeholder="Search guests..." value={q} onChange={(e) => setQ(e.target.value)} />
              <Select value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
                <option value="">All Categories</option>
                <option value="bride_family">Bride's Family</option>
                <option value="groom_family">Groom's Family</option>
                <option value="friends">Friends</option>
                <option value="vip">VIP</option>
              </Select>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-gold/25 text-charcoal/60 uppercase">
                    <th className="py-2.5">Guest</th>
                    <th>Category</th>
                    <th>Invite Status</th>
                    <th>RSVP</th>
                    <th className="text-right">Personal Link</th>
                  </tr>
                </thead>
                <tbody>
                  {guests.map((g: any) => (
                    <tr key={g.id} className="border-b border-gold/15">
                      <td className="py-3 font-medium text-forest">{g.full_name}<div className="text-[11px] text-charcoal/60">{g.email || g.phone}</div></td>
                      <td><Badge>{g.category}</Badge></td>
                      <td><Badge variant="sage">{g.invite_status} ({g.opened_count}x)</Badge></td>
                      <td><Badge variant={g.rsvp_status === "attending" ? "forest" : "gold"}>{g.rsvp_status} ({g.rsvp_guest_count})</Badge></td>
                      <td className="text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(g.personal_url);
                            pushToast("Personal invite link copied!", "success");
                          }}
                          className="inline-flex items-center gap-1 rounded-full border border-forest/30 px-2.5 py-1 text-forest hover:bg-forest hover:text-ivory"
                        >
                          <Copy className="h-3 w-3" /> Copy
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <Card className="space-y-3">
            <h3 className="font-serif text-2xl font-semibold text-forest">Guest Wishes Moderation</h3>
            {(wishesRes?.data || []).map((w: any) => (
              <div key={w.id} className="flex items-start justify-between rounded-xl border border-gold/20 p-3 text-sm">
                <div>
                  <strong className="text-forest">{w.sender_name}</strong>
                  <p className="text-charcoal/80">{w.message}</p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await apiRequest(`/wishes/${w.id}`, { method: "PATCH", body: JSON.stringify({ is_hidden: !w.is_hidden }) });
                      qc.invalidateQueries({ queryKey: ["invitation-wishes", id] });
                    }}
                    title="Hide/Show"
                    className="p-1.5 rounded hover:bg-ivory-warm"
                  >
                    <EyeOff className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await apiRequest(`/wishes/${w.id}`, { method: "DELETE" });
                      qc.invalidateQueries({ queryKey: ["invitation-wishes", id] });
                    }}
                    title="Delete"
                    className="p-1.5 rounded text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </Card>
        </div>
      </div>
    </div>
  );
};
