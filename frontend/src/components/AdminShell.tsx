import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { ReactNode, useEffect, useMemo } from "react";
import {
  Link2,
  Palette,
  BarChart3,
  User,
  Settings,
  LogOut,
  ExternalLink,
  LayoutDashboard,
  Handshake,
  QrCode,
  CreditCard,
  Contact,
  ScanLine,
  ArrowLeft,
  X,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { LynqLogo } from "@/components/LynqLogo";
import { SetupChecklist } from "@/components/admin/SetupChecklist";
import { TourLauncher } from "@/components/admin/TourLauncher";
import { TourWelcomePrompt } from "@/components/admin/TourWelcomePrompt";
import { TourCompleteModal } from "@/components/admin/TourCompleteModal";
import { useAdminGuidedTour } from "@/hooks/useAdminGuidedTour";
import { useAuth } from "@/contexts/AuthContext";
import { useManageBusiness } from "@/contexts/ManageBusinessContext";
import { publicSiteHost } from "@/lib/site";
import { usePlatformFeatures } from "@/contexts/PlatformFeaturesContext";
import { cn } from "@/lib/utils";
import type { PlatformFeature } from "@/lib/platform";

type NavItem = {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
  flag?: PlatformFeature;
};

type NavSection = {
  title: string;
  items: NavItem[];
};

const NAV_SECTIONS: NavSection[] = [
  {
    title: "Dashboard",
    items: [
      { to: "/admin/overview", label: "Overview", icon: LayoutDashboard, end: true },
      { to: "/admin/analytics", label: "Analytics", icon: BarChart3 },
    ],
  },
  {
    title: "Your page",
    items: [
      { to: "/admin/links", label: "Links", icon: Link2 },
      { to: "/admin/design", label: "Design", icon: Palette },
      { to: "/admin/contact-card", label: "Contact card", icon: Contact },
    ],
  },
  {
    title: "Business",
    items: [
      { to: "/admin/partner", label: "Partner", icon: Handshake, flag: "partnerPortal" },
      { to: "/admin/qr-studio", label: "QR Studio", icon: QrCode, flag: "qrV2" },
      { to: "/admin/card-scanner", label: "Card Scanner", icon: ScanLine, flag: "cardScanner" },
      { to: "/admin/billing", label: "Billing", icon: CreditCard, flag: "billing" },
    ],
  },
  {
    title: "Account",
    items: [
      { to: "/admin/profile", label: "Profile", icon: User },
      { to: "/admin/settings", label: "Settings", icon: Settings },
    ],
  },
];

function navLinkClass(isActive: boolean) {
  return cn(
    "relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
    isActive
      ? "bg-primary/10 text-primary before:absolute before:left-0 before:top-1/2 before:h-5 before:w-0.5 before:-translate-y-1/2 before:rounded-full before:bg-primary"
      : "text-muted-foreground hover:bg-muted/80 hover:text-foreground",
  );
}

export function AdminShell({ children }: { children: ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, requestLogout } = useAuth();
  const { isManaging, managedBusiness, stopManage } = useManageBusiness();
  const { isEnabled } = usePlatformFeatures();
  useAdminGuidedTour();

  const blockedWhenManaging = ["/admin/partner", "/admin/settings"];
  useEffect(() => {
    if (!isManaging) return;
    if (blockedWhenManaging.some((p) => location.pathname.startsWith(p))) {
      navigate("/admin/overview", { replace: true });
    }
  }, [isManaging, location.pathname, navigate]);

  const pageUsername = isManaging ? managedBusiness!.username : user?.username;
  const pageLabel = isManaging
    ? managedBusiness!.display_name?.trim() || `@${managedBusiness!.username}`
    : null;

  const sections = useMemo(() => {
    const source = isManaging
      ? NAV_SECTIONS.map((section) => {
          if (section.title === "Business") {
            return { ...section, items: section.items.filter((item) => item.to !== "/admin/partner") };
          }
          if (section.title === "Account") {
            return { ...section, items: section.items.filter((item) => item.to !== "/admin/settings") };
          }
          return section;
        })
      : NAV_SECTIONS;
    return source
      .map((section) => ({
        ...section,
        items: section.items.filter((item) => {
          if (item.flag && !isEnabled(item.flag)) return false;
          if (item.to === "/admin/card-scanner" && !user?.card_scanner_access) return false;
          return true;
        }),
      }))
      .filter((section) => section.items.length > 0);
  }, [isEnabled, isManaging, user?.card_scanner_access]);

  const flatNav = useMemo(() => sections.flatMap((s) => s.items), [sections]);

  const isWideAdminPage =
    location.pathname.startsWith("/admin/design") ||
    location.pathname.startsWith("/admin/appearance") ||
    location.pathname.startsWith("/admin/links") ||
    location.pathname.startsWith("/admin/qr-studio") ||
    location.pathname.startsWith("/admin/card-scanner");

  return (
    <div
      className={cn(
        "w-full bg-muted/30 md:pl-64",
        isWideAdminPage ? "min-h-screen md:flex md:h-dvh md:flex-col md:overflow-hidden" : "min-h-screen",
      )}
    >
      <aside className="lynq-admin-sidebar fixed inset-y-0 left-0 z-30 hidden w-64 flex-col overflow-hidden border-r border-border bg-white md:flex">
        <div className="shrink-0 border-b border-border/60 px-4 py-4">
          <LynqLogo to="/admin/overview" className="h-7" showWordmark theme="light" />
        </div>

        {isManaging && (
          <div className="shrink-0 border-b border-amber-200 bg-amber-50 px-3 py-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-700">Managing business</p>
            <p className="mt-0.5 truncate text-sm font-medium text-amber-950">{pageLabel}</p>
            <Button
              variant="outline"
              size="sm"
              className="mt-2 w-full justify-start border-amber-300 bg-white text-amber-900 hover:bg-amber-100"
              onClick={() => {
                stopManage();
                window.location.href = "/admin/overview";
              }}
            >
              <ArrowLeft className="mr-2 h-4 w-4" /> Exit to my dashboard
            </Button>
          </div>
        )}

        <nav className="lynq-admin-sidebar-nav min-h-0 flex-1 overflow-y-auto px-3 py-3" data-tour="sidebar-nav">
          {sections.map((section) => (
            <div key={section.title} className="mb-4 last:mb-1">
              <p className="mb-1 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/60">
                {section.title}
              </p>
              <div className="space-y-0.5">
                {section.items.map((n) => (
                  <NavLink
                    key={n.to}
                    to={n.to}
                    end={n.end}
                    data-tour={
                      n.to === "/admin/design"
                        ? "nav-design"
                        : n.to === "/admin/qr-studio"
                          ? "nav-qr-studio"
                          : n.to === "/admin/contact-card"
                            ? "nav-contact-card"
                            : n.to === "/admin/analytics"
                              ? "nav-analytics"
                              : undefined
                    }
                    className={({ isActive }) => navLinkClass(isActive)}
                  >
                    <n.icon className="h-4 w-4 shrink-0" />
                    {n.label}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>

        <div className="mt-auto shrink-0 space-y-2 border-t border-border bg-muted/20 p-3">
          {!isManaging && <SetupChecklist />}
          {!isManaging && <TourLauncher />}
          {pageUsername && (
            <a
              href={`/${pageUsername}`}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-2 truncate rounded-lg border border-border bg-white px-3 py-2 text-xs text-muted-foreground transition hover:border-primary/25 hover:bg-muted/60 hover:text-foreground"
            >
              <ExternalLink className="h-3.5 w-3.5 shrink-0 text-primary/80" />
              <span className="truncate">{publicSiteHost()}/{pageUsername}</span>
            </a>
          )}
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start text-muted-foreground hover:bg-muted hover:text-foreground"
            onClick={requestLogout}
          >
            <LogOut className="mr-2 h-4 w-4" /> Sign out
          </Button>
        </div>
      </aside>

      <main
        className={cn(
          "overflow-x-hidden",
          isWideAdminPage
            ? "flex min-h-0 flex-col max-md:min-h-screen md:min-h-0 md:flex-1 md:overflow-hidden"
            : "min-h-screen",
        )}
      >
        {isManaging && (
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-950">
            <p>
              Editing <span className="font-semibold">{pageLabel}</span> as campus partner
            </p>
            <Button
              variant="outline"
              size="sm"
              className="shrink-0 border-amber-300 bg-white hover:bg-amber-100"
              onClick={() => {
                stopManage();
                window.location.href = "/admin/overview";
              }}
            >
              <X className="mr-1 h-4 w-4" /> Exit to my dashboard
            </Button>
          </div>
        )}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b bg-background p-3 md:hidden">
          <LynqLogo className="h-6" showWordmark theme="light" />
          <div className="flex items-center gap-1">
            {!isManaging && <TourLauncher variant="mobile" />}
            <Button variant="ghost" size="sm" onClick={requestLogout}>
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
        <nav
          className="flex shrink-0 flex-nowrap gap-0 overflow-x-auto scroll-smooth border-b bg-background md:hidden [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          data-tour="mobile-nav"
        >
          {flatNav.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}
              data-tour={
                n.to === "/admin/design"
                  ? "mobile-nav-design"
                  : n.to === "/admin/qr-studio"
                    ? "mobile-nav-qr"
                    : n.to === "/admin/contact-card"
                      ? "mobile-nav-contact"
                      : n.to === "/admin/analytics"
                        ? "mobile-nav-analytics"
                        : undefined
              }
              className={({ isActive }) =>
                cn(
                  "flex-shrink-0 whitespace-nowrap px-4 py-3 text-xs font-medium",
                  isActive ? "border-b-2 border-brand text-foreground" : "text-muted-foreground",
                )
              }
            >
              {n.label}
            </NavLink>
          ))}
        </nav>
        <div
          className={
            isWideAdminPage
              ? "min-h-0 flex-1 max-md:flex-none max-md:overflow-visible md:overflow-hidden"
              : "mx-auto max-w-5xl p-4 md:p-8"
          }
        >
          {children}
        </div>
      </main>
      {!isManaging && <TourWelcomePrompt />}
      {!isManaging && <TourCompleteModal />}
    </div>
  );
}
