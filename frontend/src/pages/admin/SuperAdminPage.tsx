import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";

type OverviewResponse = {
  enabled_features: string[];
  stats: {
    total_users: number;
    total_partners: number;
    total_business_owners: number;
    active_subscriptions: number;
    paid_subscriptions: number;
    profile_views_30d: number;
    link_clicks_30d: number;
    leads_30d: number;
  };
  recent_users: Array<{
    id: string;
    username: string;
    email: string;
    role: string | null;
    created_at: string;
  }>;
  top_partners: Array<{
    partner_id: string;
    partner_username: string;
    partner_display_name: string | null;
    referred_businesses: number;
    total_commission_cents: number;
    pending_commission_cents: number;
    paid_commission_cents: number;
  }>;
};

type Commission = {
  id: string;
  partner_id: string;
  business_user_id: string;
  event_type: string;
  amount_cents: number;
  currency: string;
  status: string;
  notes: string | null;
  created_at: string;
  partner_username?: string;
  partner_display_name?: string | null;
  business_username?: string;
  business_display_name?: string | null;
};

const STATUSES = ["pending", "approved", "paid", "rejected"] as const;
const FILTERS = ["all", ...STATUSES] as const;

function formatMoney(cents: number, currency = "INR") {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency }).format(cents / 100);
}

function StatCard({ title, value, subtitle }: { title: string; value: string | number; subtitle?: string }) {
  return (
    <Card className="p-4">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{title}</p>
      <p className="mt-2 text-2xl font-bold">{value}</p>
      {subtitle && <p className="mt-1 text-xs text-muted-foreground">{subtitle}</p>}
    </Card>
  );
}

export default function SuperAdminPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("pending");

  const { data: overview, isLoading: overviewLoading } = useQuery({
    queryKey: ["super-admin-overview"],
    queryFn: async () => (await api.get<OverviewResponse>("/platform/admin/overview")).data,
  });

  const { data: rows = [], isLoading: commissionsLoading } = useQuery({
    queryKey: ["admin-commissions", filter],
    queryFn: async () => {
      const query = filter === "all" ? "" : `?status=${filter}`;
      return (await api.get<{ commissions: Commission[] }>(`/platform/commissions/admin${query}`)).data.commissions;
    },
  });

  const updateStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      await api.patch(`/platform/commissions/admin/${id}/status`, { status });
    },
    onSuccess: () => {
      toast.success("Commission updated");
      qc.invalidateQueries({ queryKey: ["admin-commissions"] });
      qc.invalidateQueries({ queryKey: ["super-admin-overview"] });
    },
    onError: (err) => {
      toast.error((err as { response?: { data?: { error?: string } } }).response?.data?.error ?? "Update failed");
    },
  });

  if (user?.role !== "super_admin") {
    return (
      <Card className="p-8 text-center">
        <h1 className="text-xl font-semibold">Super Admin Only</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          You need a super admin account to view complete website-wide data.
        </p>
      </Card>
    );
  }

  if (overviewLoading) return <div className="h-64 animate-pulse rounded-xl bg-muted" />;
  if (!overview) return <Card className="p-6">Unable to load super admin data.</Card>;

  const s = overview.stats;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Super Admin - Platform Control Center</h1>
        <p className="mt-1 text-muted-foreground">Complete visibility into users, partners, subscriptions, and traffic.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {overview.enabled_features.map((f) => (
            <Badge key={f} variant="secondary">
              {f}
            </Badge>
          ))}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Total Users" value={s.total_users} subtitle={`${s.total_business_owners} business owners`} />
        <StatCard title="Partners" value={s.total_partners} subtitle="Registered campus partners" />
        <StatCard title="Paid Subscriptions" value={s.paid_subscriptions} subtitle={`${s.active_subscriptions} active total`} />
        <StatCard title="Leads (30 days)" value={s.leads_30d} subtitle="CRM funnel intake" />
        <StatCard title="Profile Views (30 days)" value={s.profile_views_30d} />
        <StatCard title="Link Clicks (30 days)" value={s.link_clicks_30d} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-4">
          <h2 className="text-lg font-semibold">Recent Users</h2>
          <div className="mt-3 divide-y">
            {overview.recent_users.map((u) => (
              <div key={u.id} className="flex items-center justify-between py-2">
                <div>
                  <p className="font-medium">@{u.username}</p>
                  <p className="text-xs text-muted-foreground">{u.email}</p>
                </div>
                <div className="text-right">
                  <Badge variant="outline" className="capitalize">
                    {u.role ?? "owner"}
                  </Badge>
                  <p className="mt-1 text-xs text-muted-foreground">{new Date(u.created_at).toLocaleDateString()}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-4">
          <h2 className="text-lg font-semibold">Top Partners</h2>
          <div className="mt-3 divide-y">
            {overview.top_partners.map((p) => (
              <div key={p.partner_id} className="py-2">
                <p className="font-medium">{p.partner_display_name || `@${p.partner_username}`}</p>
                <p className="text-xs text-muted-foreground">
                  {p.referred_businesses} referred businesses - pending {formatMoney(p.pending_commission_cents)} - paid{" "}
                  {formatMoney(p.paid_commission_cents)}
                </p>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card className="p-4">
        <h2 className="text-lg font-semibold">Commission Approvals</h2>
        <p className="mt-1 text-sm text-muted-foreground">Review and update commission payout statuses.</p>
        <Tabs value={filter} onValueChange={(v) => setFilter(v as (typeof FILTERS)[number])} className="mt-3">
          <TabsList className="flex h-auto flex-wrap">
            {FILTERS.map((status) => (
              <TabsTrigger key={status} value={status} className="capitalize">
                {status}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        {commissionsLoading ? (
          <div className="mt-4 h-24 animate-pulse rounded bg-muted" />
        ) : rows.length === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">No commissions found for this filter.</p>
        ) : (
          <div className="mt-4 divide-y rounded border">
            {rows.map((c) => (
              <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div>
                  <p className="font-medium">{c.event_type.replace(/_/g, " ")}</p>
                  <p className="text-sm text-muted-foreground">{c.notes ?? "—"}</p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(c.created_at).toLocaleString()} - partner{" "}
                    <span className="font-medium">{c.partner_display_name || c.partner_username || c.partner_id.slice(0, 8)}</span>{" "}
                    - business{" "}
                    <span className="font-medium">
                      {c.business_display_name || c.business_username || c.business_user_id.slice(0, 8)}
                    </span>
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-semibold">{formatMoney(c.amount_cents, c.currency)}</p>
                  <Badge variant="secondary" className="capitalize">
                    {c.status}
                  </Badge>
                  <div className="mt-2 flex gap-1">
                    {STATUSES.filter((s2) => s2 !== c.status).map((s2) => (
                      <Button
                        key={s2}
                        size="sm"
                        variant="outline"
                        disabled={updateStatus.isPending}
                        onClick={() => updateStatus.mutate({ id: c.id, status: s2 })}
                        className="capitalize"
                      >
                        {s2}
                      </Button>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
