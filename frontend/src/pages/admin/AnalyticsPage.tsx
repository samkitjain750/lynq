import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAdminQueryScope } from "@/hooks/useAdminQueryScope";
import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from "recharts";
import { Contact, Eye, MousePointerClick, TrendingUp } from "lucide-react";

const COLORS = ["#22d3ee", "#a3e635", "#fb7185", "#facc15", "#a78bfa", "#34d399"];

const PERIODS = [
  { id: "7", label: "7 days", days: 7, bucket: "day" as const },
  { id: "30", label: "30 days", days: 30, bucket: "day" as const },
  { id: "90", label: "90 days", days: 90, bucket: "week" as const },
  { id: "365", label: "1 year", days: 365, bucket: "month" as const },
];

function bucketKey(date: Date, bucket: "day" | "week" | "month") {
  if (bucket === "month") return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
  if (bucket === "week") {
    const d = new Date(date);
    d.setDate(d.getDate() - d.getDay());
    return d.toISOString().slice(0, 10);
  }
  return date.toISOString().slice(0, 10);
}

function bucketLabel(key: string, bucket: "day" | "week" | "month") {
  if (bucket === "month") {
    const [y, m] = key.split("-");
    return new Date(Number(y), Number(m) - 1).toLocaleString("default", { month: "short" });
  }
  return key.slice(5);
}

type AnalyticsPayload = {
  views: Array<{ created_at: string; country: string | null; device: string | null }>;
  clicks: Array<{ created_at: string; country: string | null; device: string | null; link_id: string }>;
  contact_saves: Array<{ created_at: string; country: string | null; device: string | null }>;
  links: Array<{ id: string; title: string; click_count: number }>;
};

export default function AnalyticsPage() {
  const [period, setPeriod] = useState("30");
  const scope = useAdminQueryScope();
  const cfg = PERIODS.find((p) => p.id === period) ?? PERIODS[1];

  const { data, isLoading } = useQuery({
    queryKey: ["analytics", cfg.days, scope],
    queryFn: async () => {
      const { data } = await api.get<AnalyticsPayload>("/analytics", { params: { days: cfg.days } });
      return {
        ...data,
        contact_saves: data.contact_saves ?? [],
      };
    },
  });

  if (isLoading || !data) return <div className="h-96 animate-pulse rounded-xl bg-muted" />;

  const totalViews = data.views.length;
  const totalClicks = data.clicks.length;
  const totalContactSaves = data.contact_saves.length;
  const ctr = totalViews ? Math.round((totalClicks / totalViews) * 100) : 0;

  const chartMap = new Map<string, { date: string; views: number; clicks: number; saves: number }>();
  for (let i = cfg.days - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const k = bucketKey(d, cfg.bucket);
    if (!chartMap.has(k)) chartMap.set(k, { date: bucketLabel(k, cfg.bucket), views: 0, clicks: 0, saves: 0 });
  }
  data.views.forEach((v) => {
    const k = bucketKey(new Date(v.created_at), cfg.bucket);
    const e = chartMap.get(k);
    if (e) e.views++;
  });
  data.clicks.forEach((c) => {
    const k = bucketKey(new Date(c.created_at), cfg.bucket);
    const e = chartMap.get(k);
    if (e) e.clicks++;
  });
  data.contact_saves.forEach((s) => {
    const k = bucketKey(new Date(s.created_at), cfg.bucket);
    const e = chartMap.get(k);
    if (e) e.saves++;
  });
  const chartData = Array.from(chartMap.values());

  const deviceMap = new Map<string, number>();
  data.clicks.forEach((c) => deviceMap.set(c.device ?? "unknown", (deviceMap.get(c.device ?? "unknown") ?? 0) + 1));
  data.contact_saves.forEach((s) =>
    deviceMap.set(s.device ?? "unknown", (deviceMap.get(s.device ?? "unknown") ?? 0) + 1),
  );
  const devices = Array.from(deviceMap, ([name, value]) => ({ name, value }));
  const totalDevice = devices.reduce((s, d) => s + d.value, 0) || 1;

  const engagementTotal = totalClicks + totalContactSaves || 1;
  const countryMap = new Map<string, number>();
  data.clicks.forEach((c) => {
    const k = c.country?.trim() || "—";
    countryMap.set(k, (countryMap.get(k) ?? 0) + 1);
  });
  data.contact_saves.forEach((s) => {
    const k = s.country?.trim() || "—";
    countryMap.set(k, (countryMap.get(k) ?? 0) + 1);
  });
  const unknownCountryCount = countryMap.get("—") ?? 0;
  const knownCountryTotal =
    Array.from(countryMap.entries())
      .filter(([name]) => name !== "—")
      .reduce((sum, [, value]) => sum + value, 0) || 1;
  const countries = Array.from(countryMap, ([name, value]) => ({
    name,
    value,
    pct: Math.round((value / knownCountryTotal) * 100),
  }))
    .filter((c) => c.name !== "—")
    .sort((a, b) => b.value - a.value)
    .slice(0, 5);

  const periodClickByLink = new Map<string, number>();
  data.clicks.forEach((c) => {
    periodClickByLink.set(c.link_id, (periodClickByLink.get(c.link_id) ?? 0) + 1);
  });
  const topItems = [
    ...data.links.map((l) => ({
      id: l.id,
      title: l.title,
      count: periodClickByLink.get(l.id) ?? 0,
    })),
    ...(totalContactSaves > 0 || data.links.length > 0
      ? [{ id: "__contact_save__", title: "Save contact", count: totalContactSaves }]
      : []),
  ]
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  return (
    <div>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-3xl font-bold tracking-tight">Analytics</h1>
        <Tabs value={period} onValueChange={setPeriod}>
          <TabsList>
            {PERIODS.map((p) => (
              <TabsTrigger key={p.id} value={p.id}>
                {p.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat icon={Eye} label="Total views" value={totalViews} />
        <Stat icon={MousePointerClick} label="Total clicks" value={totalClicks} />
        <Stat icon={Contact} label="Contact saves" value={totalContactSaves} sub="Save contact taps" />
        <Stat
          icon={TrendingUp}
          label="CTR"
          value={`${ctr}%`}
          sub={totalViews ? "Clicks ÷ Views × 100" : undefined}
        />
      </div>
      <Card className="mt-6 p-6">
        <h2 className="mb-4 text-lg font-semibold">Views, clicks & saves</h2>
        <div className="h-72">
          <ResponsiveContainer>
            <BarChart data={chartData}>
              <XAxis dataKey="date" fontSize={11} />
              <YAxis fontSize={11} />
              <Tooltip />
              <Bar dataKey="views" fill="#a3e635" radius={[4, 4, 0, 0]} name="Views" />
              <Bar dataKey="clicks" fill="#22d3ee" radius={[4, 4, 0, 0]} name="Clicks" />
              <Bar dataKey="saves" fill="#fb7185" radius={[4, 4, 0, 0]} name="Contact saves" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <Card className="p-6">
          <h2 className="mb-4 text-lg font-semibold">Top actions</h2>
          {topItems.length === 0 ? (
            <p className="text-sm text-muted-foreground">No activity yet.</p>
          ) : (
            <ul className="space-y-2">
              {topItems.map((l) => (
                <li key={l.id} className="flex items-center justify-between rounded-lg border p-3">
                  <span className="truncate text-sm">{l.title}</span>
                  <span className="text-sm font-semibold tabular-nums">{l.count}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card className="p-6">
          <h2 className="mb-4 text-lg font-semibold">Device breakdown</h2>
          {devices.length === 0 ? (
            <p className="text-sm text-muted-foreground">No data yet.</p>
          ) : (
            <>
              <div className="h-48">
                <ResponsiveContainer>
                  <PieChart>
                    <Pie data={devices} dataKey="value" nameKey="name" innerRadius={40} outerRadius={70}>
                      {devices.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
                {devices.map((d) => (
                  <li key={d.name} className="flex justify-between">
                    <span className="capitalize">{d.name}</span>
                    <span>{Math.round((d.value / totalDevice) * 100)}%</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Card>
      </div>
      <Card className="mt-6 p-6">
        <h2 className="mb-4 text-lg font-semibold">Top countries</h2>
        {countries.length === 0 ? (
          <p className="text-sm text-muted-foreground">No data yet.</p>
        ) : (
          <>
            <ul className="space-y-2">
              {countries.map((c) => (
                <li key={c.name} className="flex items-center justify-between rounded-lg border p-3">
                  <span className="text-sm">{c.name}</span>
                  <span className="text-sm font-semibold">
                    {c.value} ({c.pct}%)
                  </span>
                </li>
              ))}
            </ul>
            {unknownCountryCount > 0 && (
              <p className="mt-3 text-xs text-muted-foreground">
                {unknownCountryCount} event{unknownCountryCount === 1 ? "" : "s"} could not be mapped to a
                country (VPN, private network, or missing IP).
              </p>
            )}
          </>
        )}
      </Card>
    </div>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
  sub,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: number | string;
  sub?: string;
}) {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <span className="text-sm text-muted-foreground">{label}</span>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </div>
      <div className="mt-2 text-3xl font-bold tabular-nums">{value}</div>
      {sub && <p className="mt-1 text-xs text-muted-foreground">{sub}</p>}
    </Card>
  );
}
