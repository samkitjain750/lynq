import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { Mail } from "lucide-react";

type ContactSubmission = {
  id: string;
  full_name: string;
  email: string;
  subject: string | null;
  category: string;
  message: string;
  status: "new" | "contacted" | "closed";
  created_at: string;
};

const STATUSES = ["new", "contacted", "closed"] as const;

const CATEGORY_LABELS: Record<string, string> = {
  support: "Support",
  billing: "Billing",
  partnership: "Partnership",
  legal: "Legal",
  feature: "Feature Request",
  other: "Other",
};

export default function SuperAdminSupportPage() {
  const qc = useQueryClient();
  const [filter, setFilter] = useState<string>("all");

  const { data: submissions = [], isLoading } = useQuery({
    queryKey: ["support-submissions", filter],
    queryFn: async () => {
      const q = filter === "all" ? "" : `?status=${filter}`;
      return (await api.get<{ submissions: ContactSubmission[] }>(`/platform/admin/support${q}`)).data
        .submissions;
    },
  });

  const updateStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      await api.patch(`/platform/admin/support/${id}/status`, { status });
    },
    onSuccess: () => {
      toast.success("Submission updated");
      qc.invalidateQueries({ queryKey: ["support-submissions"] });
    },
    onError: (err) => {
      toast.error(
        (err as { response?: { data?: { error?: string } } }).response?.data?.error ?? "Update failed",
      );
    },
  });

  if (isLoading) return <div className="h-64 animate-pulse rounded-xl bg-muted" />;

  return (
    <div>
      <h1 className="text-2xl font-bold">Support Inbox</h1>
      <p className="mt-1 text-muted-foreground">
        Messages from the public contact form. Reply to visitors using their email address.
      </p>

      <Tabs value={filter} onValueChange={setFilter} className="mt-6">
        <TabsList className="h-auto flex-wrap">
          <TabsTrigger value="all">All</TabsTrigger>
          {STATUSES.map((s) => (
            <TabsTrigger key={s} value={s} className="capitalize">
              {s}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <Card className="mt-4 divide-y">
        {submissions.length === 0 ? (
          <p className="p-8 text-center text-sm text-muted-foreground">
            No contact messages yet. They&apos;ll appear when visitors submit the form at /contact.
          </p>
        ) : (
          submissions.map((item) => (
            <div key={item.id} className="p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold">{item.full_name}</p>
                    <Badge variant="outline" className="capitalize">
                      {item.status}
                    </Badge>
                    <Badge variant="secondary">
                      {CATEGORY_LABELS[item.category] ?? item.category}
                    </Badge>
                  </div>
                  {item.subject ? (
                    <p className="mt-1 text-sm font-medium">{item.subject}</p>
                  ) : null}
                  <div className="mt-2 flex flex-wrap gap-4 text-sm text-muted-foreground">
                    <a href={`mailto:${item.email}`} className="inline-flex items-center gap-1 hover:text-foreground">
                      <Mail className="h-3.5 w-3.5" />
                      {item.email}
                    </a>
                    <span>{new Date(item.created_at).toLocaleString()}</span>
                  </div>
                  <p className="mt-3 whitespace-pre-wrap text-sm">{item.message}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" asChild>
                    <a href={`mailto:${item.email}`}>Reply</a>
                  </Button>
                  {STATUSES.filter((s) => s !== item.status).map((status) => (
                    <Button
                      key={status}
                      size="sm"
                      variant="secondary"
                      className="capitalize"
                      disabled={updateStatus.isPending}
                      onClick={() => updateStatus.mutate({ id: item.id, status })}
                    >
                      Mark {status}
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
