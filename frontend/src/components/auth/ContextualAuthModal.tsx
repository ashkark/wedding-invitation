import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Check, Mail, Phone, Lock, ShieldCheck } from "lucide-react";
import { apiRequest } from "@/services/apiClient";
import { useAuthStore } from "@/stores/authStore";
import { useLocalDraftStore } from "@/stores/localDraftStore";
import { useUiStore } from "@/stores/uiStore";
import { Button, Input, Modal } from "@/components/ui/DesignSystem";

interface ContextualAuthModalProps {
  open: boolean;
  onClose: () => void;
  contextMode?: "login" | "publish";
  onAuthenticated?: (migratedId: string | null) => void;
}

export const ContextualAuthModal: React.FC<ContextualAuthModalProps> = ({
  open,
  onClose,
  contextMode = "login",
  onAuthenticated,
}) => {
  const { setSession } = useAuthStore();
  const { syncAllToCloud } = useLocalDraftStore();
  const { pushToast } = useUiStore();

  const [tab, setTab] = useState<"email_otp" | "mobile" | "password">("email_otp");
  const [email, setEmail] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [devOtpHint, setDevOtpHint] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [fullName, setFullName] = useState("");
  const [mobileMode, setMobileMode] = useState<"password" | "otp">("password");
  const [mobileRegister, setMobileRegister] = useState(false);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const { data: providersRes } = useQuery({
    queryKey: ["auth-providers"],
    enabled: open,
    queryFn: () => apiRequest<any>("/auth/providers", { skipAuth: true }),
  });

  const providers = providersRes?.data || {};

  const finalizeLogin = async (authData: any) => {
    setSession(authData.access_token, authData.refresh_token, authData.user);
    const migratedId = await syncAllToCloud();
    pushToast(
      migratedId
        ? "Signed in and saved your draft permanently to your account!"
        : `Welcome, ${authData.user.full_name}`,
      "success"
    );
    onClose();
    onAuthenticated?.(migratedId);
  };

  const handleSendEmailOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    setLoading(true);
    try {
      const res = await apiRequest<any>("/auth/email-otp/send", {
        method: "POST",
        skipAuth: true,
        body: JSON.stringify({ identifier: email }),
      });
      setOtpSent(true);
      if (res.data?.dev_otp) setDevOtpHint(res.data.dev_otp);
    } catch (e: any) {
      setErr(e.message || "Could not send code");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyEmailOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    setLoading(true);
    try {
      const res = await apiRequest<any>("/auth/email-otp/verify", {
        method: "POST",
        skipAuth: true,
        body: JSON.stringify({ identifier: email, code: otpCode }),
      });
      await finalizeLogin(res.data);
    } catch (e: any) {
      setErr(e.message || "Invalid code");
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    setLoading(true);
    try {
      const res = await apiRequest<any>("/auth/login", {
        method: "POST",
        skipAuth: true,
        body: JSON.stringify({ email, password }),
      });
      await finalizeLogin(res.data);
    } catch (e: any) {
      setErr(e.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  const handleMobileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    setLoading(true);
    try {
      if (mobileMode === "password") {
        const endpoint = mobileRegister ? "/auth/mobile/register" : "/auth/mobile/login";
        const res = await apiRequest<any>(endpoint, {
          method: "POST",
          skipAuth: true,
          body: JSON.stringify(
            mobileRegister ? { phone, full_name: fullName, password } : { phone, password }
          ),
        });
        await finalizeLogin(res.data);
      } else if (!otpSent) {
        const res = await apiRequest<any>("/auth/mobile/otp/send", {
          method: "POST",
          skipAuth: true,
          body: JSON.stringify({ identifier: phone }),
        });
        setOtpSent(true);
        if (res.data?.dev_otp) setDevOtpHint(res.data.dev_otp);
      } else {
        const res = await apiRequest<any>("/auth/mobile/otp/verify", {
          method: "POST",
          skipAuth: true,
          body: JSON.stringify({ identifier: phone, code: otpCode, full_name: fullName || undefined }),
        });
        await finalizeLogin(res.data);
      }
    } catch (e: any) {
      setErr(e.message || "Mobile authentication failed");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleClick = () => {
    if (!providers.google_enabled) {
      pushToast(
        "Google Sign-In is free via OAuth 2.0—set GOOGLE_OAUTH_CLIENT_ID in .env to enable live Google popup.",
        "info"
      );
      return;
    }
    const g = (window as any).google;
    if (g?.accounts?.id) {
      g.accounts.id.initialize({
        client_id: providers.google_client_id,
        callback: async (resp: any) => {
          const res = await apiRequest<any>("/auth/oauth/google", {
            method: "POST",
            skipAuth: true,
            body: JSON.stringify({ id_token: resp.credential }),
          });
          await finalizeLogin(res.data);
        },
      });
      g.accounts.id.prompt();
    } else {
      pushToast("Google Identity Services script loading—check GOOGLE_OAUTH_CLIENT_ID.", "info");
    }
  };

  const handleFacebookClick = () => {
    if (!providers.facebook_enabled) {
      pushToast(
        "Facebook Login is free via Meta OAuth—set FACEBOOK_APP_ID & FACEBOOK_APP_SECRET in .env to enable live Facebook login.",
        "info"
      );
      return;
    }
    const fb = (window as any).FB;
    if (fb) {
      fb.login(async (resp: any) => {
        if (resp?.authResponse?.accessToken) {
          const res = await apiRequest<any>("/auth/oauth/facebook", {
            method: "POST",
            skipAuth: true,
            body: JSON.stringify({ access_token: resp.authResponse.accessToken }),
          });
          await finalizeLogin(res.data);
        }
      }, { scope: "email,public_profile" });
    } else {
      pushToast("Facebook SDK not loaded yet—ensure FACEBOOK_APP_ID is active.", "info");
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={contextMode === "publish" ? "Save & Share Invitation" : "Welcome to Pranaya Studio"}
      size="md"
    >
      <div className="space-y-5">
        <p className="text-sm text-charcoal/75">
          {contextMode === "publish"
            ? "Log in to save your invitation permanently and start inviting guests across any device."
            : "Sign in to protect your drafts permanently, publish links, and manage RSVPs."}
        </p>

        {/* Free Social Providers (Google & Facebook) */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleGoogleClick}
            className="flex items-center justify-center gap-2 rounded-xl border border-gold/40 bg-white px-3 py-2.5 text-xs font-semibold text-charcoal hover:bg-ivory-warm transition-colors"
          >
            <span className="font-bold text-blue-600">G</span> Sign in with Google
          </button>
          <button
            type="button"
            onClick={handleFacebookClick}
            className="flex items-center justify-center gap-2 rounded-xl border border-gold/40 bg-white px-3 py-2.5 text-xs font-semibold text-charcoal hover:bg-ivory-warm transition-colors"
          >
            <span className="font-bold text-blue-700">f</span> Facebook Login
          </button>
        </div>

        <div className="flex items-center gap-2 text-xs text-charcoal/50">
          <div className="h-px flex-1 bg-gold/25" />
          <span>or continue free with</span>
          <div className="h-px flex-1 bg-gold/25" />
        </div>

        {/* Auth Channel Selector */}
        <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-ivory-warm p-1 text-xs">
          <button
            type="button"
            onClick={() => { setTab("email_otp"); setOtpSent(false); setErr(""); }}
            className={`rounded-lg py-2 font-medium flex items-center justify-center gap-1 ${tab === "email_otp" ? "bg-forest text-ivory" : "text-charcoal/75"}`}
          >
            <Mail className="h-3.5 w-3.5" /> Email OTP
          </button>
          <button
            type="button"
            onClick={() => { setTab("mobile"); setOtpSent(false); setErr(""); }}
            className={`rounded-lg py-2 font-medium flex items-center justify-center gap-1 ${tab === "mobile" ? "bg-forest text-ivory" : "text-charcoal/75"}`}
          >
            <Phone className="h-3.5 w-3.5" /> Mobile
          </button>
          <button
            type="button"
            onClick={() => { setTab("password"); setErr(""); }}
            className={`rounded-lg py-2 font-medium flex items-center justify-center gap-1 ${tab === "password" ? "bg-forest text-ivory" : "text-charcoal/75"}`}
          >
            <Lock className="h-3.5 w-3.5" /> Password
          </button>
        </div>

        {err && <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">{err}</div>}

        {tab === "email_otp" && (
          !otpSent ? (
            <form onSubmit={handleSendEmailOtp} className="space-y-3">
              <Input label="Email" type="email" required placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
              <p className="text-[11px] text-charcoal/65">Verification code will be sent by email — no password needed.</p>
              <Button type="submit" className="w-full" loading={loading}>Continue</Button>
            </form>
          ) : (
            <form onSubmit={handleVerifyEmailOtp} className="space-y-3">
              <p className="text-xs text-forest">Enter the 6-digit code sent to <strong>{email}</strong>.</p>
              {devOtpHint && (
                <div className="rounded-lg bg-sage-soft/50 px-3 py-2 text-xs text-forest">
                  Dev Mode Code (SMTP unconfigured): <strong className="font-mono">{devOtpHint}</strong>
                </div>
              )}
              <Input label="6-Digit Verification Code" required maxLength={6} placeholder="123456" value={otpCode} onChange={(e) => setOtpCode(e.target.value)} />
              <Button type="submit" className="w-full" loading={loading}>Verify & Save Permanently</Button>
            </form>
          )
        )}

        {tab === "mobile" && (
          <form onSubmit={handleMobileSubmit} className="space-y-3">
            <div className="flex gap-2 text-xs">
              <button type="button" onClick={() => { setMobileMode("password"); setOtpSent(false); }} className={`flex-1 rounded-lg border py-1.5 ${mobileMode === "password" ? "border-forest bg-forest/5 font-semibold text-forest" : "border-gold/30"}`}>
                Mobile + Password (100% Free)
              </button>
              <button type="button" onClick={() => { setMobileMode("otp"); setOtpSent(false); }} className={`flex-1 rounded-lg border py-1.5 ${mobileMode === "otp" ? "border-forest bg-forest/5 font-semibold text-forest" : "border-gold/30"}`}>
                Mobile OTP (WhatsApp/Test)
              </button>
            </div>
            <Input label="Mobile Number" required placeholder="+91 98765 43210" value={phone} onChange={(e) => setPhone(e.target.value)} />
            {mobileMode === "password" ? (
              <>
                {mobileRegister && <Input label="Your Full Name" required value={fullName} onChange={(e) => setFullName(e.target.value)} />}
                <Input label="Password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
                <div className="flex justify-between items-center text-xs">
                  <button type="button" onClick={() => setMobileRegister(!mobileRegister)} className="text-forest hover:underline">
                    {mobileRegister ? "Already have a mobile account? Sign in" : "New mobile user? Register free"}
                  </button>
                </div>
                <Button type="submit" className="w-full" loading={loading}>
                  {mobileRegister ? "Register with Mobile" : "Sign In with Mobile"}
                </Button>
              </>
            ) : (
              <>
                {!otpSent ? (
                  <>
                    <p className="text-[11px] text-charcoal/65">
                      Uses free Dev/WhatsApp mode locally. Live carrier SMS OTPs require a paid SMS/Firebase Blaze provider.
                    </p>
                    <Button type="submit" className="w-full" loading={loading}>Send Mobile Code</Button>
                  </>
                ) : (
                  <>
                    {devOtpHint && (
                      <div className="rounded-lg bg-sage-soft/50 px-3 py-2 text-xs text-forest">
                        Dev Mobile OTP: <strong className="font-mono">{devOtpHint}</strong>
                      </div>
                    )}
                    <Input label="6-Digit OTP" required maxLength={6} value={otpCode} onChange={(e) => setOtpCode(e.target.value)} />
                    <Button type="submit" className="w-full" loading={loading}>Verify Mobile OTP</Button>
                  </>
                )}
              </>
            )}
          </form>
        )}

        {tab === "password" && (
          <form onSubmit={handlePasswordLogin} className="space-y-3">
            <Input label="Email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            <Input label="Password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
            <Button type="submit" className="w-full" loading={loading}>Sign In</Button>
          </form>
        )}

        <div className="rounded-xl bg-ivory-warm p-3 text-xs text-charcoal/80 space-y-1">
          {(contextMode === "publish"
            ? [
                "Your invitation is safely saved — never lose your edits",
                "Send personalized links to each guest on WhatsApp",
                "Track who opened your card and manage RSVPs",
              ]
            : [
                "No password needed with Email OTP, Google, or Facebook",
                "Completely free to draft, edit, and preview",
                "Local device drafts sync automatically on login",
              ]
          ).map((line) => (
            <div key={line} className="flex items-center gap-2">
              <Check className="h-3.5 w-3.5 text-forest shrink-0" /> {line}
            </div>
          ))}
        </div>
        <div className="flex items-center justify-center gap-1.5 text-[11px] text-charcoal/55">
          <ShieldCheck className="h-3.5 w-3.5" /> Encrypted & Privacy Protected
        </div>
      </div>
    </Modal>
  );
};
