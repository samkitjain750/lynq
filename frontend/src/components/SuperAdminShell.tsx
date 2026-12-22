import { ReactNode } from "react";
import { Link, NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  Handshake,
  CreditCard,
  IndianRupee,
  BarChart3,
  Receipt,
  LifeBuoy,
  Shield,
  Settings,
  ScrollText,
  LogOut,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { LynqLogo } from "@/components/LynqLogo";
import { BRAND } from "@/lib/branding";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/super-admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/super-admin/users", label: "Users", icon: Users },
  { to: "/super-admin/partners", label: "Partners", icon: Handshake },
  { to: "/super-admin/subscriptions", label: "Subscriptions", icon: CreditCard },
  { to: "/super-admin/revenue", label: "Revenue", icon: IndianRupee },
  { to: "/super-admin/analytics", label: "Analytics", icon: BarChart3 },
  { to: "/super-admin/transactions", label: "Transactions", icon: Receipt },
  { to: "/super-admin/support", label: "Support", icon: LifeBuoy },
  { to: "/super-admin/admins", label: "Admins", icon: Shield },
  { to: "/super-admin/system", label: "System Settings", icon: Settings },
  { to: "/super-admin/audit-logs", label: "Audit Logs", icon: ScrollText },
] as const;

export function SuperAdminShell({ children }: { children: ReactNode }) {
  const { requestLogout } = useAuth();

  return (
    <div className="min-h-screen w-full bg-muted/30 md:pl-72">
      <aside className="lynq-admin-sidebar fixed inset-y-0 left-0 z-30 hidden w-72 flex-col border-r border-border bg-white md:flex">
        <div className="border-b border-border/60 px-4 py-4">
          <Link to="/super-admin/dashboard" className="flex items-center gap-2 px-2">
            <LynqLogo className="h-7" showWordmark theme="light" />
            <div>
              <p className="text-base font-semibold text-foreground">{BRAND.name} Platform</p>
              <p className="text-xs text-muted-foreground">Super Admin Console</p>
            </div>
          </Link>
        </div>
        <nav className="lynq-admin-sidebar-nav flex-1 space-y-0.5 overflow-y-auto px-3 py-3">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:bg-muted/80 hover:text-foreground",
                )
              }
            >
              <n.icon className="h-4 w-4" />
              {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-border bg-muted/20 p-3">
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start text-muted-foreground hover:bg-muted hover:text-foreground"
            onClick={requestLogout}
          >
            <LogOut className="mr-2 h-4 w-4" /> Logout
          </Button>
        </div>
      </aside>
      <main className="min-h-screen overflow-x-hidden">
        <div className="flex items-center justify-between border-b bg-background p-3 md:hidden">
          <Link to="/super-admin/dashboard" className="flex items-center gap-2">
            <LynqLogo className="h-6" showWordmark theme="light" />
          </Link>
          <Button variant="ghost" size="sm" onClick={requestLogout}>
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
        <nav className="flex overflow-x-auto border-b bg-background md:hidden [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              className={({ isActive }) =>
                cn(
                  "flex shrink-0 items-center gap-1.5 px-3 py-3 text-xs font-medium",
                  isActive ? "border-b-2 border-primary text-foreground" : "text-muted-foreground",
                )
              }
            >
              <n.icon className="h-3.5 w-3.5" />
              {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="p-4 md:p-8">{children}</div>
      </main>
    </div>
  );
}
