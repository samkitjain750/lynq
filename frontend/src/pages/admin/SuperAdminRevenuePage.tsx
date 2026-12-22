import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

type RevenueResponse = {
  revenue: {
    today_cents: number;
    month_cents: number;
    year_cents: number;
  };
};

type Transaction = {
  id: string;
  business_user_id: string;
  business_username: string | null;
  business_display_name: string | null;
  event_type: string;
  amount_cents: number;
  currency: string;
  status: string;
  created_at: string;
};

type TransactionsResponse = {
  transactions: Transaction[];
  page: number;
  page_size: number;
  total: number;
};

function formatMoney(cents: number, currency = "INR") {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency }).format(cents / 100);
}

function StatCard({ title, value }: { title: string; value: string }) {
  return (
    <Card className="p-4">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{title}</p>
      <p className="mt-2 text-2xl font-bold">{value}</p>
    </Card>
  );
}

export default function SuperAdminRevenuePage() {
  const [page, setPage] = useState(1);
  const pageSize = 25;

  const { data: revenueData, isLoading: revenueLoading } = useQuery({
    queryKey: ["sa-revenue"],
    queryFn: async () => (await api.get<RevenueResponse>("/platform/admin/revenue")).data,
  });

  const { data: txData, isLoading: txLoading } = useQuery({
    queryKey: ["sa-transactions", page],
    queryFn: async () =>
      (await api.get<TransactionsResponse>("/platform/admin/transactions", { params: { page, page_size: pageSize } })).data,
  });

  const chartData = useMemo(() => {
    const rows = txData?.transactions ?? [];
    const map = new Map<string, number>();
    for (const tx of rows) {
      const key = new Date(tx.created_at).toLocaleDateString();
      map.set(key, (map.get(key) ?? 0) + tx.amount_cents);
    }
    return Array.from(map.entries())
      .map(([day, cents]) => ({ day, revenue: cents / 100 }))
      .slice(0, 14)
      .reverse();
  }, [txData?.transactions]);

  const totalPages = Math.max(1, Math.ceil((txData?.total ?? 0) / pageSize));

  return (
    <div className="space-y-4">
      <Card className="p-6">
        <h1 className="text-2xl font-bold">Revenue + Transactions</h1>
        <p className="mt-1 text-muted-foreground">Monitor today/month/year revenue and review transaction-level records.</p>
      </Card>

      {revenueLoading || !revenueData ? (
        <div className="h-20 animate-pulse rounded bg-muted" />
      ) : (
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard title="Today's Revenue" value={formatMoney(revenueData.revenue.today_cents)} />
          <StatCard title="Monthly Revenue" value={formatMoney(revenueData.revenue.month_cents)} />
          <StatCard title="Yearly Revenue" value={formatMoney(revenueData.revenue.year_cents)} />
        </div>
      )}

      <Card className="p-4">
        <h2 className="text-lg font-semibold">Recent Revenue Trend</h2>
        <p className="text-sm text-muted-foreground">Based on latest transaction activity (paged dataset).</p>
        <div className="mt-4 h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="day" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip formatter={(value: number) => formatMoney(Math.round(value * 100))} />
              <Bar dataKey="revenue" fill="#22c55e" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="border-b px-4 py-3">
          <h2 className="text-lg font-semibold">Transactions</h2>
        </div>
        {txLoading ? (
          <div className="h-36 animate-pulse bg-muted" />
        ) : !txData || txData.transactions.length === 0 ? (
          <p className="p-6 text-sm text-muted-foreground">No transactions found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-muted/50 text-left">
                <tr>
                  <th className="px-4 py-3">Payment ID</th>
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Event</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {txData.transactions.map((tx) => (
                  <tr key={tx.id}>
                    <td className="px-4 py-3 font-mono text-xs">{tx.id.slice(0, 12)}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium">{tx.business_display_name || tx.business_username || tx.business_user_id.slice(0, 8)}</p>
                      <p className="text-xs text-muted-foreground">{tx.business_username ? `@${tx.business_username}` : tx.business_user_id}</p>
                    </td>
                    <td className="px-4 py-3 capitalize">{tx.event_type.replace(/_/g, " ")}</td>
                    <td className="px-4 py-3 font-medium">{formatMoney(tx.amount_cents, tx.currency)}</td>
                    <td className="px-4 py-3 capitalize">{tx.status}</td>
                    <td className="px-4 py-3 text-muted-foreground">{new Date(tx.created_at).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card className="flex items-center justify-between p-3">
        <p className="text-sm text-muted-foreground">
          Page {page} of {totalPages} - {(txData?.total ?? 0).toLocaleString()} total transactions
        </p>
        <div className="flex gap-2">
          <Button variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            Previous
          </Button>
          <Button variant="outline" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
            Next
          </Button>
        </div>
      </Card>
    </div>
  );
}
