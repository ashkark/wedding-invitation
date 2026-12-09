import React from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useAuthStore } from "@/stores/authStore";
import { SiteLayout } from "@/components/layout/SiteLayout";
import { HomePage } from "@/features/home/HomePage";
import {
  AboutPage,
  ContactPage,
  HowItWorksPage,
  PricingPage,
  WeddingInvitationsLandingPage,
} from "@/features/home/StaticMarketingPages";
import { ForgotPasswordPage, LoginPage, RegisterPage } from "@/features/auth/AuthPages";
import { TemplatesPage } from "@/features/templates/TemplatesPage";
import { TemplateDetailPage } from "@/features/templates/TemplateDetailPage";
import { InvitationBuilderPage } from "@/features/invitations/InvitationBuilderPage";
import {
  FamilyContributorPage,
  JoinCoEditPage,
  PublicInvitationPage,
} from "@/features/invitations/PublicInvitationPage";
import { GuestManagerPage } from "@/features/guests/GuestManagerPage";
import { VideoMarketplacePage } from "@/features/videos/VideoMarketplacePage";
import { VideoOrderWizardPage } from "@/features/videos/VideoOrderWizardPage";
import { CustomerDashboardPage } from "@/features/dashboard/CustomerDashboardPage";
import { AdminDashboardPage } from "@/features/admin/AdminDashboardPage";
import { TemplateDemoPage } from "@/features/templates/demo/TemplateDemo";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 30_000 },
  },
});

/** Every page (and every template) opens at the top. */
const ScrollToTop: React.FC = () => {
  const { pathname } = useLocation();
  React.useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
};

const RequireAuth: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { accessToken } = useAuthStore();
  if (!accessToken) return <Navigate to="/login" replace />;
  return <>{children}</>;
};

const RequireAdmin: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { accessToken, user } = useAuthStore();
  if (!accessToken) return <Navigate to="/login?next=/admin" replace />;
  const isAdmin = user?.roles?.some((r) => r !== "customer");
  if (!isAdmin) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
};

export const AppRoutes: React.FC = () => (
  <>
  <ScrollToTop />
  <Routes>
    {/* Public Guest Invitation Pages (standalone without SaaS header chrome) */}
    <Route path="/i/:slug" element={<PublicInvitationPage />} />
    <Route path="/templates/:slug/demo" element={<TemplateDemoPage />} />
    <Route path="/contribute/:token" element={<FamilyContributorPage />} />

    {/* Main Platform Shell */}
    <Route element={<SiteLayout />}>
      <Route path="/" element={<HomePage />} />
      <Route path="/wedding-invitations" element={<WeddingInvitationsLandingPage />} />
      <Route path="/templates" element={<TemplatesPage />} />
      <Route path="/templates/:slug" element={<TemplateDetailPage />} />
      <Route path="/videos" element={<VideoMarketplacePage />} />
      <Route path="/videos/:slug/order" element={<VideoOrderWizardPage />} />
      <Route path="/how-it-works" element={<HowItWorksPage />} />
      <Route path="/pricing" element={<PricingPage />} />
      <Route path="/about" element={<AboutPage />} />
      <Route path="/contact" element={<ContactPage />} />

      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />

      {/* Guest-First Instant Builder & Dashboard Routes (no mandatory login required) */}
      <Route path="/edit" element={<InvitationBuilderPage />} />
      <Route path="/edit/:id" element={<InvitationBuilderPage />} />
      <Route path="/builder/:id" element={<InvitationBuilderPage />} />
      <Route path="/join-invite/:token" element={<JoinCoEditPage />} />
      <Route path="/dashboard" element={<CustomerDashboardPage initialTab="overview" />} />

      {/* Customer Cloud-Protected Routes */}
      <Route path="/dashboard/videos" element={<RequireAuth><CustomerDashboardPage initialTab="videos" /></RequireAuth>} />
      <Route path="/dashboard/support" element={<RequireAuth><CustomerDashboardPage initialTab="support" /></RequireAuth>} />
      <Route path="/dashboard/invitations/:id/guests" element={<RequireAuth><GuestManagerPage /></RequireAuth>} />

      {/* Admin Studio */}
      <Route path="/admin" element={<RequireAdmin><AdminDashboardPage /></RequireAdmin>} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Route>
  </Routes>
  </>
);

export const App: React.FC = () => (
  <QueryClientProvider client={queryClient}>
    <AppRoutes />
  </QueryClientProvider>
);

export default App;
