import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { CrmLead } from "@/lib/platform";
import { usePlatformFeatures } from "@/contexts/PlatformFeaturesContext";
import { PlatformDisabled } from "@/components/admin/PlatformDisabled";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { MessageSquare, Phone, Mail } from "lucide-react";

const STATUSES = ["new", "contacted", "qualified", "won", "lost"] as const;

export default function CrmPage() {
  const { isEnabled } = usePlatformFeatures();
  if (!isEnabled("crm")) return <PlatformDisabled feature="CRM" />;
  return <CrmContent />;
}

function CrmContent() {
  const qc = useQueryClient();
  const [filter, setFilter] = useState<string>("all");

  const { data: leads = [], isLoading } = useQuery({
    queryKey: ["crm-leads", filter],
    queryFn: async () => {
      const q = filter === "all" ? "" : `?status=${filter}`;
      return (await api.get<{ leads: CrmLead[] }>(`/platform/leads${q}`)).data.leads;
    },
  });

  const updateStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      await api.patch(`/platform/leads/${id}/status`, { status });
    },
    onSuccess: () => {
      toast.success("Lead updated");
      qc.invalidateQueries({ queryKey: ["crm-leads"] });
    },
    onError: (err) => {
      toast.error((err as { response?: { data?: { error?: string } } }).response?.data?.error ?? "Update failed");
    },
  });

  if (isLoading) return <div className="h-64 animate-pulse rounded-xl bg-muted" />;

  return (
    <div>
      <h1 className="text-2xl font-bold">CRM Leads</h1>
      <p className="mt-1 text-muted-foreground">
        Leads from your public profile contact form. Visitors can submit without logging in.
      </p>

      <Tabs value={filter} onValueChange={setFilter} className="mt-6">
        <TabsList className="flex-wrap h-auto">
          <TabsTrigger value="all">All</TabsTrigger>
          {STATUSES.map((s) => (
            <TabsTrigger key={s} value={s} className="capitalize">{s}</TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <Card className="mt-4 divide-y">
        {leads.length === 0 ? (
          <p className="p-8 text-center text-sm text-muted-foreground">
            No leads yet. They&apos;ll appear when visitors submit the contact form on your public profile.
          </p>
        ) : (
          leads.map((lead) => (
            <div key={lead.id} className="p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-semibold">{lead.name}</p>
                    <Badge variant="outline" className="capitalize">{lead.status}</Badge>
                    <Badge variant="secondary">{lead.source}</Badge>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-4 text-sm text-muted-foreground">
                    {lead.email && (
                      <span className="flex items-center gap-1"><Mail className="h-3.5 w-3.5" />{lead.email}</span>
                    )}
                    {lead.phone && (
                      <span className="flex items-center gap-1"><Phone className="h-3.5 w-3.5" />{lead.phone}</span>
                    )}
                  </div>
                  {lead.message && (
                    <p className="mt-2 flex gap-2 text-sm"><MessageSquare className="mt-0.5 h-3.5 w-3.5 shrink-0" />{lead.message}</p>
                  )}
                  <p className="mt-1 text-xs text-muted-foreground">{new Date(lead.created_at).toLocaleString()}</p>
                </div>
                <div className="flex flex-wrap gap-1">
                  {STATUSES.filter((s) => s !== lead.status).map((s) => (
                    <Button
                      key={s}
                      size="sm"
                      variant="outline"
                      className="capitalize text-xs"
                      disabled={updateStatus.isPending}
                      onClick={() => updateStatus.mutate({ id: lead.id, status: s })}
                    >
                      {s}
                    </Button>
                  ))}
                </div>
              </div>
            </div>
          ))
        )}
      </Card>
    </div>
  );
}
