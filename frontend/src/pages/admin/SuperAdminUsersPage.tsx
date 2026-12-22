import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

type UserRow = {
  id: string;
  username: string;
  email: string;
  role: string | null;
  verified: number;
  created_at: string;
};

type UsersResponse = {
  users: UserRow[];
  page: number;
  page_size: number;
  total: number;
};

export default function SuperAdminUsersPage() {
  const qc = useQueryClient();
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"all" | "active" | "suspended">("all");
  const [page, setPage] = useState(1);
  const pageSize = 20;

  const { data, isLoading } = useQuery({
    queryKey: ["sa-users", search, status, page],
    queryFn: async () =>
      (
        await api.get<UsersResponse>("/platform/admin/users", {
          params: { search, status, page, page_size: pageSize },
        })
      ).data,
  });

  const totalPages = useMemo(() => Math.max(1, Math.ceil((data?.total ?? 0) / pageSize)), [data?.total]);

  const statusMutation = useMutation({
    mutationFn: async ({ id, next }: { id: string; next: "active" | "suspended" }) => {
      await api.patch(`/platform/admin/users/${id}/status`, { status: next });
    },
    onSuccess: () => {
      toast.success("User status updated");
      qc.invalidateQueries({ queryKey: ["sa-users"] });
    },
    onError: (err) => {
      toast.error((err as { response?: { data?: { error?: string } } }).response?.data?.error ?? "Update failed");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/platform/admin/users/${id}`);
    },
    onSuccess: () => {
      toast.success("User deleted");
      qc.invalidateQueries({ queryKey: ["sa-users"] });
    },
    onError: (err) => {
      toast.error((err as { response?: { data?: { error?: string } } }).response?.data?.error ?? "Delete failed");
    },
  });

  function applySearch() {
    setPage(1);
    setSearch(searchInput.trim());
  }

  return (
    <div className="space-y-4">
      <Card className="p-6">
        <h1 className="text-2xl font-bold">Users Management</h1>
        <p className="mt-1 text-muted-foreground">Search, filter, suspend/activate, and delete platform users.</p>
      </Card>

      <Card className="p-4">
        <div className="flex flex-wrap gap-2">
          <Input
            placeholder="Search username or email"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && applySearch()}
            className="max-w-sm"
          />
          <Button onClick={applySearch}>Search</Button>
          <div className="ml-auto flex gap-1">
            {(["all", "active", "suspended"] as const).map((s) => (
              <Button
                key={s}
                variant={status === s ? "default" : "outline"}
                onClick={() => {
                  setStatus(s);
                  setPage(1);
                }}
                className="capitalize"
              >
                {s}
              </Button>
            ))}
          </div>
        </div>
      </Card>

      <Card className="overflow-hidden">
        {isLoading ? (
          <div className="h-40 animate-pulse bg-muted" />
        ) : !data || data.users.length === 0 ? (
          <p className="p-6 text-sm text-muted-foreground">No users found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-muted/50 text-left">
                <tr>
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Joined</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {data.users.map((u) => {
                  const isActive = u.verified === 1;
                  const role = u.role ?? "owner";
                  return (
                    <tr key={u.id}>
                      <td className="px-4 py-3">
                        <p className="font-medium">@{u.username}</p>
                        <p className="text-xs text-muted-foreground">{u.email}</p>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant="outline" className="capitalize">
                          {role}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={isActive ? "default" : "secondary"}>{isActive ? "Active" : "Suspended"}</Badge>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{new Date(u.created_at).toLocaleDateString()}</td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1">
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={statusMutation.isPending || role === "super_admin"}
                            onClick={() =>
                              statusMutation.mutate({
                                id: u.id,
                                next: isActive ? "suspended" : "active",
                              })
                            }
                          >
                            {isActive ? "Suspend" : "Activate"}
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            disabled={deleteMutation.isPending || role === "super_admin"}
                            onClick={() => {
                              if (window.confirm(`Delete @${u.username}? This action is irreversible.`)) {
                                deleteMutation.mutate(u.id);
                              }
                            }}
                          >
                            Delete
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card className="flex items-center justify-between p-3">
        <p className="text-sm text-muted-foreground">
          Page {page} of {totalPages} - {(data?.total ?? 0).toLocaleString()} total users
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
