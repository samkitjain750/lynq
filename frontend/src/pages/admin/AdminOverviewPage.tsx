import { Link, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { useManageBusiness } from "@/contexts/ManageBusinessContext";
import { useAdminQueryScope } from "@/hooks/useAdminQueryScope";
import { GettingStartedCard } from "@/components/admin/GettingStartedCard";
import { TourLauncher } from "@/components/admin/TourLauncher";
import { ProfileQrCard } from "@/components/ProfileQrCard";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Eye, MousePointerClick, Link2, Palette, BarChart3, ArrowRight } from "lucide-react";
import { BRAND } from "@/lib/branding";

export default function AdminOverviewPage() {
  const { user } = useAuth();
  const scope = useAdminQueryScope();
  const { isManaging, managedBusiness } = useManageBusiness();
  const [searchParams] = useSearchParams();
  const welcome = searchParams.get("welcome") === "1";

  const { data: pageProfile } = useQuery({
    queryKey: ["my-profile", scope],
    queryFn: async () => (await api.get<{ username: string; display_name: string | null }>("/users/profile")).data,
    enabled: Boolean(user),
  });

  const pageUsername = pageProfile?.username ?? (isManaging ? managedBusiness?.username : user?.username);
  const pageDisplayName = pageProfile?.display_name ?? (isManaging ? managedBusiness?.display_name : user?.display_name);

  const { data: analytics } = useQuery({
    queryKey: ["analytics", 7, scope],
    queryFn: async () => {
      const { data } = await api.get<{ views: unknown[]; clicks: unknown[]; links: { title: string; click_count: number }[] }>(
        "/analytics",
        { params: { days: 7 } },
      );
      return data;
    },
  });

  const { data: links } = useQuery({
    queryKey: ["links", scope],
    queryFn: async () => {
      const { data } = await api.get<unknown[]>("/links");
      return data;
    },
  });

  const views7d = analytics?.views.length ?? 0;
  const clicks7d = analytics?.clicks.length ?? 0;
  const topLink = analytics?.links[0];

  return (
    <div>
      <h1 className="mb-2 text-3xl font-bold tracking-tight">
        {isManaging ? (
          <>Managing {pageDisplayName?.trim() || `@${pageUsername}`}</>
        ) : (
          <>Welcome{pageDisplayName ? `, ${pageDisplayName.split(" ")[0]}` : ""}</>
        )}
      </h1>
      <p className="mb-6 text-muted-foreground">
        {isManaging
          ? `Set up @${pageUsername}'s page — links, design, profile, and analytics.`
          : `Your ${BRAND.name} dashboard — manage links, track growth, and share your page.`}
      </p>

      {!isManaging && <GettingStartedCard welcome={welcome} />}

      {pageUsername && <ProfileQrCard username={pageUsername} />}

      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Link2} label="Total links" value={links?.length ?? 0} />
        <StatCard icon={Eye} label="Views (7d)" value={views7d} />
        <StatCard icon={MousePointerClick} label="Clicks (7d)" value={clicks7d} />
        <StatCard icon={BarChart3} label="Top link" value={topLink ? topLink.click_count : 0} sub={topLink?.title} />
      </div>

      <h2 className="mb-4 text-lg font-semibold">Quick actions</h2>
      <div className="mb-4 grid gap-4 sm:grid-cols-2">
        {!isManaging && <TourLauncher variant="card" className="sm:col-span-2" />}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[
          { to: "/admin/links", label: "Manage links", desc: "Add, edit, reorder your links", icon: Link2 },
          { to: "/admin/design", label: "Customize look", desc: "Themes, colors, fonts", icon: Palette },
          { to: "/admin/analytics", label: "View analytics", desc: "Views, clicks, devices", icon: BarChart3 },
        ].map((a) => (
          <Link key={a.to} to={a.to}>
            <Card className="flex h-full items-center gap-4 p-5 transition hover:border-brand/50 hover:shadow-md">
              <div className="rounded-lg bg-accent p-3 text-accent-foreground">
                <a.icon className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <div className="font-semibold">{a.label}</div>
                <div className="text-sm text-muted-foreground">{a.desc}</div>
              </div>
              <ArrowRight className="h-4 w-4 text-muted-foreground" />
            </Card>
          </Link>
        ))}
      </div>

      {pageUsername && (
        <Card className="mt-8 flex flex-col items-start gap-3 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-semibold">Your page is live</h3>
            <p className="text-sm text-muted-foreground">/{pageUsername}</p>
          </div>
          <Button asChild className="bg-brand text-brand-foreground hover:bg-brand/90">
            <a href={`/${pageUsername}`} target="_blank" rel="noreferrer">View public page</a>
          </Button>
        </Card>
      )}
    </div>
  );
}

function StatCard({ icon: Icon, label, value, sub }: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: number;
  sub?: string;
}) {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <span className="text-sm text-muted-foreground">{label}</span>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </div>
      <div className="mt-2 text-3xl font-bold tabular-nums">{value}</div>
      {sub && <p className="mt-1 truncate text-xs text-muted-foreground">{sub}</p>}
    </Card>
  );
}
