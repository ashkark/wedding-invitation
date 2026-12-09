import React, { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiRequest } from "@/services/apiClient";
import { useAuthStore } from "@/stores/authStore";
import { useLocalDraftStore } from "@/stores/localDraftStore";
import { useUiStore } from "@/stores/uiStore";
import { LANGUAGE_OPTIONS } from "@/utils/i18n";
import { ContextualAuthModal } from "@/components/auth/ContextualAuthModal";
import { Button, Card, Input, Select } from "@/components/ui/DesignSystem";

const loginSchema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

const registerSchema = z.object({
  full_name: z.string().min(2, "Full name must be at least 2 characters"),
  email: z.string().email("Enter a valid email"),
  phone: z.string().optional(),
  password: z.string().min(8, "Password must be at least 8 characters"),
  preferred_language: z.string().default("en"),
  privacy_consent: z.boolean().refine((v) => v, "Consent is required to proceed"),
});

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { setSession } = useAuthStore();
  const { syncAllToCloud } = useLocalDraftStore();
  const { pushToast } = useUiStore();
  const [err, setErr] = useState("");
  const [instantAuthOpen, setInstantAuthOpen] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof loginSchema>>({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (values: z.infer<typeof loginSchema>) => {
    setErr("");
    try {
      const res = await apiRequest<any>("/auth/login", {
        method: "POST",
        skipAuth: true,
        body: JSON.stringify(values),
      });
      setSession(res.data.access_token, res.data.refresh_token, res.data.user);
      await syncAllToCloud();
      pushToast(`Welcome back, ${res.data.user.full_name}`, "success");
      const next = params.get("next");
      if (next) return navigate(next);
      const isAdmin = res.data.user.roles?.some((r: string) => r !== "customer");
      navigate(isAdmin ? "/admin" : "/dashboard");
    } catch (e: any) {
      setErr(e.message || "Login failed");
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <Card className="space-y-6">
        <div className="text-center space-y-1">
          <h1 className="font-serif text-4xl font-semibold text-forest">Welcome Back</h1>
          <p className="text-sm text-charcoal/70">Sign in to manage your invitations, guests, and video orders.</p>
        </div>
        {err && <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-700">{err}</div>}
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input label="Email" type="email" {...register("email")} error={errors.email?.message} />
          <Input label="Password" type="password" {...register("password")} error={errors.password?.message} />
          <div className="flex justify-end">
            <Link to="/forgot-password" className="text-xs text-forest hover:underline">Forgot password?</Link>
          </div>
          <Button type="submit" className="w-full" loading={isSubmitting}>Sign In</Button>
        </form>
        <div className="space-y-2 border-t border-gold/20 pt-4 text-center">
          <p className="text-[11px] uppercase tracking-wider text-charcoal/55">Or use fast free options</p>
          <Button type="button" variant="outline" className="w-full" onClick={() => setInstantAuthOpen(true)}>
            Google · Facebook · Email OTP · Mobile Number
          </Button>
        </div>
        <p className="text-center text-xs text-charcoal/70">
          New to Pranaya Studio? <Link to="/register" className="font-semibold text-forest hover:underline">Create an account</Link>
        </p>
      </Card>
      <ContextualAuthModal
        open={instantAuthOpen}
        onClose={() => setInstantAuthOpen(false)}
        contextMode="login"
        onAuthenticated={(migratedId) => navigate(migratedId ? `/edit/${migratedId}` : "/dashboard")}
      />
    </div>
  );
};

export const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const { setSession } = useAuthStore();
  const { syncAllToCloud } = useLocalDraftStore();
  const { pushToast } = useUiStore();
  const [err, setErr] = useState("");
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof registerSchema>>({
    resolver: zodResolver(registerSchema),
    defaultValues: { preferred_language: "en", privacy_consent: true },
  });

  const onSubmit = async (values: z.infer<typeof registerSchema>) => {
    setErr("");
    try {
      const res = await apiRequest<any>("/auth/register", {
        method: "POST",
        skipAuth: true,
        body: JSON.stringify(values),
      });
      setSession(res.data.access_token, res.data.refresh_token, res.data.user);
      const migratedId = await syncAllToCloud();
      pushToast("Account created! Your studio workspace is ready.", "success");
      navigate(migratedId ? `/edit/${migratedId}` : "/templates");
    } catch (e: any) {
      setErr(e.message || "Registration failed");
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <Card className="space-y-6">
        <div className="text-center space-y-1">
          <h1 className="font-serif text-4xl font-semibold text-forest">Create Your Studio Account</h1>
          <p className="text-sm text-charcoal/70">Design invitations, preview before paying, and manage RSVPs effortlessly.</p>
        </div>
        {err && <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-700">{err}</div>}
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input label="Full Name" {...register("full_name")} error={errors.full_name?.message} />
          <Input label="Email" type="email" {...register("email")} error={errors.email?.message} />
          <Input label="WhatsApp / Phone" {...register("phone")} placeholder="+91 98765 43210" />
          <Select label="Preferred Interface Language" {...register("preferred_language")}>
            {LANGUAGE_OPTIONS.map((l) => (
              <option key={l.code} value={l.code}>{l.label} ({l.native})</option>
            ))}
          </Select>
          <Input label="Password" type="password" {...register("password")} error={errors.password?.message} />
          <label className="flex items-start gap-2 text-xs text-charcoal/80">
            <input type="checkbox" className="mt-0.5 accent-forest" {...register("privacy_consent")} />
            <span>I consent to secure processing of my wedding details and uploaded photos per Pranaya Studio's privacy standards.</span>
          </label>
          {errors.privacy_consent && <p className="text-xs text-red-600">{errors.privacy_consent.message}</p>}
          <Button type="submit" className="w-full" loading={isSubmitting}>Create Account</Button>
        </form>
        <p className="text-center text-xs text-charcoal/70">
          Already registered? <Link to="/login" className="font-semibold text-forest hover:underline">Log in</Link>
        </p>
      </Card>
    </div>
  );
};

export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest("/auth/forgot-password", {
      method: "POST",
      skipAuth: true,
      body: JSON.stringify({ email }),
    });
    setSent(true);
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <Card className="space-y-4">
        <h1 className="font-serif text-3xl font-semibold text-forest">Reset Password</h1>
        {sent ? (
          <p className="text-sm text-charcoal/80">If an account exists for {email}, password reset instructions have been sent.</p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input label="Account Email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            <Button type="submit" className="w-full">Send Reset Link</Button>
          </form>
        )}
      </Card>
    </div>
  );
};
