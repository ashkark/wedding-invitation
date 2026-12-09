import React, { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/services/apiClient";
import { InvitationData } from "@/types/api";
import { useAuthStore } from "@/stores/authStore";
import { useUiStore } from "@/stores/uiStore";
import { ContextualAuthModal } from "@/components/auth/ContextualAuthModal";
import { ConfigurableInvitationView } from "@/components/invitation/ConfigurableInvitationView";
import { Button, Card, Input, Skeleton } from "@/components/ui/DesignSystem";

export const PublicInvitationPage: React.FC = () => {
  const { slug } = useParams();
  const [params] = useSearchParams();
  const guestToken = params.get("g");
  const qc = useQueryClient();
  const { pushToast } = useUiStore();

  const { data, isLoading, error } = useQuery({
    queryKey: ["public-invitation", slug, guestToken],
    queryFn: () =>
      apiRequest<InvitationData>(
        `/public/invitations/${slug}${guestToken ? `?g=${encodeURIComponent(guestToken)}` : ""}`,
        { skipAuth: true }
      ),
  });

  if (isLoading) return <div className="mx-auto max-w-3xl p-8"><Skeleton className="h-[640px]" /></div>;
  if (error || !data?.data) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <Card className="space-y-3">
          <h1 className="font-serif text-4xl font-semibold text-forest">Invitation Unavailable</h1>
          <p className="text-sm text-charcoal/70">This wedding invitation may still be in draft mode or the URL has changed.</p>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-ivory-warm py-8 px-4">
      <div className="mx-auto max-w-3xl">
        <ConfigurableInvitationView
          invitation={data.data}
          isPublicLive
          guestToken={guestToken}
          onSubmitRsvp={async (payload) => {
            await apiRequest(`/public/rsvp/${guestToken || slug}`, {
              method: "POST",
              skipAuth: true,
              body: JSON.stringify(payload),
            });
            pushToast("Thank you! Your RSVP is confirmed.", "success");
          }}
          onSubmitWish={async (payload) => {
            await apiRequest(`/public/invitations/${slug}/wishes`, {
              method: "POST",
              skipAuth: true,
              body: JSON.stringify(payload),
            });
            pushToast("Your blessing has been posted.", "success");
            qc.invalidateQueries({ queryKey: ["public-invitation", slug, guestToken] });
          }}
        />
      </div>
    </div>
  );
};

export const FamilyContributorPage: React.FC = () => {
  const { token } = useParams();
  const qc = useQueryClient();
  const { pushToast } = useUiStore();
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [contributorName, setContributorName] = useState("");

  const { data } = useQuery({
    queryKey: ["contributor-ctx", token],
    queryFn: () => apiRequest<any>(`/public/contributor/${token}`, { skipAuth: true }),
  });

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest(`/public/contributor/${token}/guests?contributor_name=${encodeURIComponent(contributorName || "Family Member")}`, {
      method: "POST",
      skipAuth: true,
      body: JSON.stringify({ full_name: fullName, phone: phone || null, category: "bride_family" }),
    });
    setFullName("");
    setPhone("");
    pushToast("Guest added to family group!", "success");
    qc.invalidateQueries({ queryKey: ["contributor-ctx", token] });
  };

  const ctx = data?.data;
  if (!ctx) return <div className="p-12 text-center">Loading contributor access...</div>;

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 space-y-6">
      <Card className="space-y-4">
        <h1 className="font-serif text-3xl font-semibold text-forest">{ctx.invitation_title} — {ctx.group_name}</h1>
        <p className="text-sm text-charcoal/75">Add family or friends to this wedding group directly.</p>
        <form onSubmit={handleAdd} className="grid gap-3 sm:grid-cols-2">
          <Input label="Your Name (Contributor)" required value={contributorName} onChange={(e) => setContributorName(e.target.value)} />
          <Input label="Guest Full Name" required value={fullName} onChange={(e) => setFullName(e.target.value)} />
          <Input label="Phone / WhatsApp" value={phone} onChange={(e) => setPhone(e.target.value)} />
          <div className="flex items-end"><Button type="submit" className="w-full">Add Guest</Button></div>
        </form>
      </Card>
      <Card className="space-y-2">
        <h2 className="font-serif text-2xl font-semibold text-forest">Added Guests ({ctx.guests.length})</h2>
        {ctx.guests.map((g: any) => (
          <div key={g.id} className="flex justify-between border-b border-gold/15 py-2 text-sm">
            <span>{g.full_name}</span>
            <span className="text-charcoal/60">{g.phone || "—"}</span>
          </div>
        ))}
      </Card>
    </div>
  );
};

export const JoinCoEditPage: React.FC = () => {
  const { token } = useParams();
  const navigate = useNavigate();
  const { accessToken } = useAuthStore();
  const { pushToast } = useUiStore();
  const [authOpen, setAuthOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const joinNow = async () => {
    if (!token) return;
    try {
      const res = await apiRequest<{ invitation_id: string; slug: string }>(`/invitations/join/${token}`, {
        method: "POST",
      });
      pushToast("Joined wedding invitation as co-editor!", "success");
      navigate(`/edit/${res.data.invitation_id}`, { replace: true });
    } catch (e: any) {
      setErrorMsg(e.message || "Invalid or expired co-editing link.");
    }
  };

  useEffect(() => {
    if (accessToken) {
      joinNow();
    } else {
      setAuthOpen(true);
    }
  }, [accessToken, token]);

  return (
    <div className="mx-auto max-w-md px-4 py-16 text-center">
      <Card className="space-y-4">
        <h1 className="font-serif text-3xl font-semibold text-forest">Co-Editing Invitation</h1>
        {errorMsg ? (
          <p className="text-sm text-red-600">{errorMsg}</p>
        ) : (
          <p className="text-sm text-charcoal/75">
            {accessToken ? "Accepting your co-editor access..." : "Sign in to join and co-edit this wedding invitation."}
          </p>
        )}
        {!accessToken && <Button onClick={() => setAuthOpen(true)}>Sign In to Join</Button>}
      </Card>
      <ContextualAuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        contextMode="login"
        onAuthenticated={() => joinNow()}
      />
    </div>
  );
};
