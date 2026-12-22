import { Routes, Route, Navigate } from "react-router-dom";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { AdminLayout } from "@/layouts/AdminLayout";
import { SuperAdminLayout } from "@/layouts/SuperAdminLayout";
import LandingPage from "@/pages/LandingPage";
import AuthPage from "@/pages/AuthPage";
import TemplatesPage from "@/pages/TemplatesPage";
import LearnPage from "@/pages/LearnPage";
import PricingPage from "@/pages/PricingPage";
import TermsPage from "@/pages/legal/TermsPage";
import PrivacyPage from "@/pages/legal/PrivacyPage";
import CookiesPage from "@/pages/legal/CookiesPage";
import AcceptableUsePage from "@/pages/legal/AcceptableUsePage";
import ContactPage from "@/pages/ContactPage";
import PublicProfilePage from "@/pages/PublicProfilePage";
import PublicLinkPage from "@/pages/PublicLinkPage";
import { NotFoundPage } from "@/pages/NotFoundPage";
import AdminOverviewPage from "@/pages/admin/AdminOverviewPage";
import LinksPage from "@/pages/admin/LinksPage";
import AppearancePage from "@/pages/admin/AppearancePage";
import AnalyticsPage from "@/pages/admin/AnalyticsPage";
import ProfilePage from "@/pages/admin/ProfilePage";
import ContactCardPage from "@/pages/admin/ContactCardPage";
import SettingsPage from "@/pages/admin/SettingsPage";
import PartnerPortalPage from "@/pages/admin/PartnerPortalPage";
import QrStudioPage from "@/pages/admin/QrStudioPage";
import CardScannerPage from "@/pages/admin/CardScannerPage";
import BillingPage from "@/pages/admin/BillingPage";
import SuperAdminPage from "@/pages/admin/SuperAdminPage";
import SuperAdminUsersPage from "@/pages/admin/SuperAdminUsersPage";
import SuperAdminPartnersPage from "@/pages/admin/SuperAdminPartnersPage";
import SuperAdminRevenuePage from "@/pages/admin/SuperAdminRevenuePage";
import SuperAdminSupportPage from "@/pages/admin/SuperAdminSupportPage";
import { Card } from "@/components/ui/card";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

function SuperAdminDataPage({ title, subtitle, endpoint }: { title: string; subtitle: string; endpoint: string }) {
  const { data, isLoading } = useQuery({
    queryKey: ["super-admin-page", endpoint],
    queryFn: async () => (await api.get(endpoint)).data as Record<string, unknown>,
  });

  return (
    <div className="space-y-4">
      <Card className="p-6">
        <h1 className="text-2xl font-bold">{title}</h1>
        <p className="mt-2 text-muted-foreground">{subtitle}</p>
      </Card>
      <Card className="p-4">
        {isLoading ? (
          <div className="h-32 animate-pulse rounded bg-muted" />
        ) : (
          <pre className="max-h-[60vh] overflow-auto rounded bg-muted p-3 text-xs">{JSON.stringify(data, null, 2)}</pre>
        )}
      </Card>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<AuthPage mode="login" />} />
      <Route path="/register" element={<AuthPage mode="register" />} />
      <Route path="/forgot-password" element={<AuthPage mode="forgot" />} />
      <Route path="/auth" element={<Navigate to="/login" replace />} />
      <Route path="/templates" element={<TemplatesPage />} />
      <Route path="/learn" element={<LearnPage />} />
      <Route path="/pricing" element={<PricingPage />} />
      <Route path="/terms" element={<TermsPage />} />
      <Route path="/privacy" element={<PrivacyPage />} />
      <Route path="/cookies" element={<CookiesPage />} />
      <Route path="/acceptable-use" element={<AcceptableUsePage />} />
      <Route path="/contact" element={<ContactPage />} />
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowRoles={["owner", "user", "partner", "admin"]}>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/admin/overview" replace />} />
        <Route path="overview" element={<AdminOverviewPage />} />
        <Route path="links" element={<LinksPage />} />
        <Route path="design" element={<AppearancePage />} />
        <Route path="appearance" element={<Navigate to="/admin/design" replace />} />
        <Route path="analytics" element={<AnalyticsPage />} />
        <Route path="socials" element={<Navigate to="/admin/links" replace />} />
        <Route path="contact-card" element={<ContactCardPage />} />
        <Route path="partner" element={<PartnerPortalPage />} />
        <Route path="qr-studio" element={<QrStudioPage />} />
        <Route path="qr" element={<Navigate to="/admin/qr-studio" replace />} />
        <Route path="card-scanner" element={<CardScannerPage />} />
        <Route path="card-scanner/history" element={<CardScannerPage />} />
        <Route path="card-scanner/:cardId" element={<CardScannerPage />} />
        <Route path="billing" element={<BillingPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>
      <Route
        path="/super-admin"
        element={
          <ProtectedRoute allowRoles={["super_admin"]}>
            <SuperAdminLayout />
          </ProtectedRoute>
        }
      >
        <Route path="dashboard" element={<SuperAdminPage />} />
        <Route path="users" element={<SuperAdminUsersPage />} />
        <Route path="partners" element={<SuperAdminPartnersPage />} />
        <Route path="subscriptions" element={<SuperAdminDataPage title="Subscriptions" subtitle="Plan distribution, renewals, expiries, and subscription operations." endpoint="/platform/admin/subscriptions" />} />
        <Route path="revenue" element={<SuperAdminRevenuePage />} />
        <Route path="analytics" element={<SuperAdminDataPage title="Analytics" subtitle="Global traffic, clicks, countries, devices, and top-performing assets." endpoint="/platform/admin/analytics" />} />
        <Route path="transactions" element={<SuperAdminRevenuePage />} />
        <Route path="support" element={<SuperAdminSupportPage />} />
        <Route path="admins" element={<SuperAdminDataPage title="Admins" subtitle="Role and permission assignment for platform operators." endpoint="/platform/admin/admins" />} />
        <Route path="system" element={<SuperAdminDataPage title="System Settings" subtitle="Core platform settings, security, and integrations." endpoint="/platform/admin/system" />} />
        <Route path="audit-logs" element={<SuperAdminDataPage title="Audit Logs" subtitle="Admin actions, payment changes, and system-level audit trail." endpoint="/platform/admin/audit-logs" />} />
        <Route index element={<Navigate to="/super-admin/dashboard" replace />} />
      </Route>
      <Route path="/:username/:linkSlug" element={<PublicLinkPage />} />
      <Route path="/:username" element={<PublicProfilePage />} />
      <Route path="*" element={<NotFoundPage variant="page" />} />
    </Routes>
  );
}
