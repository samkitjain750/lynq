import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { Copy, Plus } from "lucide-react";

type PartnerRow = {
  partner_id: string;
  user_id: string;
  partner_username: string;
  partner_email: string;
  partner_display_name: string | null;
  referral_code: string;
  active: number;
  referred_businesses: number;
  pending_commission_cents: number;
  approved_commission_cents: number;
  paid_commission_cents: number;
};

type CommissionRow = {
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

type UserSearchRow = {
  id: string;
  username: string;
  email: string;
  role: string | null;
};

type CreatedPartnerResponse = {
  partner: { id: string; referral_code: string };
  login_email: string;
  temporary_password?: string;
};

const STATUSES = ["all", "pending", "approved", "paid", "rejected"] as const;

function formatMoney(cents: number, currency = "INR") {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency }).format(cents / 100);
}

export default function SuperAdminPartnersPage() {
  const qc = useQueryClient();
  const [status, setStatus] = useState<(typeof STATUSES)[number]>("pending");
  const [addOpen, setAddOpen] = useState(false);
  const [addMode, setAddMode] = useState<"existing" | "new">("existing");
  const [userSearch, setUserSearch] = useState("");
  const [userQuery, setUserQuery] = useState("");
  const [selectedUser, setSelectedUser] = useState<UserSearchRow | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [referralCode, setReferralCode] = useState("");
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [credentials, setCredentials] = useState<CreatedPartnerResponse | null>(null);

  const { data: partnersData, isLoading: partnersLoading } = useQuery({
    queryKey: ["sa-partners"],
    queryFn: async () => (await api.get<{ partners: PartnerRow[] }>("/platform/admin/partners")).data,
  });

  const { data: userResults } = useQuery({
    queryKey: ["sa-partner-user-search", userQuery],
    queryFn: async () =>
      (await api.get<{ users: UserSearchRow[] }>("/platform/admin/users", {
        params: { search: userQuery, status: "active", page: 1, page_size: 10 },
      })).data.users,
    enabled: addOpen && addMode === "existing" && userQuery.length > 0,
  });

  const { data: commissionsData, isLoading: commissionsLoading } = useQuery({
    queryKey: ["sa-partner-commissions", status],
    queryFn: async () => {
      const query = status === "all" ? "" : `?status=${status}`;
      return (await api.get<{ commissions: CommissionRow[] }>(`/platform/commissions/admin${query}`)).data;
    },
  });

  const mutateStatus = useMutation({
    mutationFn: async ({ id, next }: { id: string; next: "approved" | "rejected" | "paid" }) =>
      api.patch(`/platform/commissions/admin/${id}/status`, { status: next }),
    onSuccess: () => {
      toast.success("Commission status updated");
      qc.invalidateQueries({ queryKey: ["sa-partner-commissions"] });
      qc.invalidateQueries({ queryKey: ["sa-partners"] });
    },
    onError: (err) => {
      toast.error((err as { response?: { data?: { error?: string } } }).response?.data?.error ?? "Update failed");
    },
  });

  const togglePartner = useMutation({
    mutationFn: async ({ id, active }: { id: string; active: boolean }) =>
      api.patch(`/platform/admin/partners/${id}`, { active }),
    onSuccess: () => {
      toast.success("Partner updated");
      qc.invalidateQueries({ queryKey: ["sa-partners"] });
    },
    onError: (err) => {
      toast.error((err as { response?: { data?: { error?: string } } }).response?.data?.error ?? "Update failed");
    },
  });

  const createPartner = useMutation({
    mutationFn: async () => {
      if (addMode === "existing") {
        if (!selectedUser) throw new Error("Select a user");
        return (
          await api.post<CreatedPartnerResponse>("/platform/admin/partners", {
            user_id: selectedUser.id,
            ...(displayName.trim() ? { display_name: displayName.trim() } : {}),
            ...(referralCode.trim() ? { referral_code: referralCode.trim() } : {}),
          })
        ).data;
      }
      return (
        await api.post<CreatedPartnerResponse>("/platform/admin/partners", {
          fullName: fullName.trim(),
          username: username.trim(),
          email: email.trim(),
          ...(password ? { password } : {}),
          ...(displayName.trim() ? { display_name: displayName.trim() } : {}),
          ...(referralCode.trim() ? { referral_code: referralCode.trim() } : {}),
        })
      ).data;
    },
    onSuccess: (data) => {
      toast.success("Campus partner created");
      qc.invalidateQueries({ queryKey: ["sa-partners"] });
      resetAddForm();
      setAddOpen(false);
      if (data.temporary_password) setCredentials(data);
    },
    onError: (err) => {
      toast.error((err as { response?: { data?: { error?: string } } }).response?.data?.error ?? "Create failed");
    },
  });

  function resetAddForm() {
    setSelectedUser(null);
    setUserSearch("");
    setUserQuery("");
    setDisplayName("");
    setReferralCode("");
    setFullName("");
    setUsername("");
    setEmail("");
    setPassword("");
  }

  async function copyText(label: string, value: string) {
    await navigator.clipboard.writeText(value);
    toast.success(`${label} copied`);
  }

  return (
    <div className="space-y-4">
      <Card className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">Partners + Commission Approvals</h1>
            <p className="mt-1 text-muted-foreground">
              Create campus partners, manage referral codes, and approve commissions.
            </p>
          </div>
          <Button onClick={() => setAddOpen(true)}>
            <Plus className="mr-1 h-4 w-4" /> Add campus partner
          </Button>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="border-b px-4 py-3">
          <h2 className="text-lg font-semibold">Partner Performance</h2>
        </div>
        {partnersLoading ? (
          <div className="h-32 animate-pulse bg-muted" />
        ) : !partnersData || partnersData.partners.length === 0 ? (
          <p className="p-6 text-sm text-muted-foreground">No partners yet. Add a campus partner to get started.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-muted/50 text-left">
                <tr>
                  <th className="px-4 py-3">Partner</th>
                  <th className="px-4 py-3">Referral code</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Referrals</th>
                  <th className="px-4 py-3">Pending</th>
                  <th className="px-4 py-3">Approved</th>
                  <th className="px-4 py-3">Paid</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {partnersData.partners.map((p) => (
                  <tr key={p.partner_id}>
                    <td className="px-4 py-3">
                      <p className="font-medium">{p.partner_display_name || `@${p.partner_username}`}</p>
                      <p className="text-xs text-muted-foreground">{p.partner_email}</p>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <span className="font-mono text-xs">{p.referral_code}</span>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          className="h-7 w-7"
                          onClick={() => copyText("Referral code", p.referral_code)}
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={p.active ? "default" : "secondary"}>{p.active ? "Active" : "Inactive"}</Badge>
                    </td>
                    <td className="px-4 py-3">{p.referred_businesses}</td>
                    <td className="px-4 py-3">{formatMoney(p.pending_commission_cents)}</td>
                    <td className="px-4 py-3">{formatMoney(p.approved_commission_cents)}</td>
                    <td className="px-4 py-3">{formatMoney(p.paid_commission_cents)}</td>
                    <td className="px-4 py-3">
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={togglePartner.isPending}
                        onClick={() => togglePartner.mutate({ id: p.partner_id, active: !p.active })}
                      >
                        {p.active ? "Deactivate" : "Activate"}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card className="p-4">
        <h2 className="text-lg font-semibold">Commission Queue</h2>
        <Tabs value={status} onValueChange={(v) => setStatus(v as (typeof STATUSES)[number])} className="mt-3">
          <TabsList className="flex h-auto flex-wrap">
            {STATUSES.map((s) => (
              <TabsTrigger key={s} value={s} className="capitalize">
                {s}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        {commissionsLoading ? (
          <div className="mt-4 h-28 animate-pulse rounded bg-muted" />
        ) : !commissionsData || commissionsData.commissions.length === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">No commission records for this filter.</p>
        ) : (
          <div className="mt-4 divide-y rounded border">
            {commissionsData.commissions.map((c) => (
              <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div>
                  <p className="font-medium">{c.event_type.replace(/_/g, " ")}</p>
                  <p className="text-sm text-muted-foreground">
                    Partner: {c.partner_display_name || c.partner_username || c.partner_id.slice(0, 8)} | Business:{" "}
                    {c.business_display_name || c.business_username || c.business_user_id.slice(0, 8)}
                  </p>
                  {c.notes && <p className="text-xs text-muted-foreground">{c.notes}</p>}
                  <p className="text-xs text-muted-foreground">{new Date(c.created_at).toLocaleString()}</p>
                </div>
                <div className="text-right">
                  <p className="font-semibold">{formatMoney(c.amount_cents, c.currency)}</p>
                  <Badge className="capitalize" variant="secondary">
                    {c.status}
                  </Badge>
                  <div className="mt-2 flex flex-wrap justify-end gap-1">
                    {c.status !== "approved" && (
                      <Button size="sm" variant="outline" onClick={() => mutateStatus.mutate({ id: c.id, next: "approved" })}>
                        Approve
                      </Button>
                    )}
                    {c.status !== "rejected" && (
                      <Button size="sm" variant="outline" onClick={() => mutateStatus.mutate({ id: c.id, next: "rejected" })}>
                        Reject
                      </Button>
                    )}
                    {c.status !== "paid" && (
                      <Button size="sm" onClick={() => mutateStatus.mutate({ id: c.id, next: "paid" })}>
                        Mark Paid
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Dialog
        open={addOpen}
        onOpenChange={(open) => {
          setAddOpen(open);
          if (!open) resetAddForm();
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Add campus partner</DialogTitle>
            <DialogDescription>
              Promote an existing user or create a new partner account with a referral code.
            </DialogDescription>
          </DialogHeader>

          <Tabs value={addMode} onValueChange={(v) => setAddMode(v as "existing" | "new")}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="existing">Existing user</TabsTrigger>
              <TabsTrigger value="new">New account</TabsTrigger>
            </TabsList>

            <TabsContent value="existing" className="mt-4 space-y-3">
              <div className="flex gap-2">
                <Input
                  placeholder="Search username or email"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && setUserQuery(userSearch.trim())}
                />
                <Button type="button" variant="outline" onClick={() => setUserQuery(userSearch.trim())}>
                  Search
                </Button>
              </div>
              {selectedUser ? (
                <div className="rounded-md border p-3 text-sm">
                  <p className="font-medium">@{selectedUser.username}</p>
                  <p className="text-muted-foreground">{selectedUser.email}</p>
                  <Button type="button" size="sm" variant="ghost" className="mt-2 h-8 px-2" onClick={() => setSelectedUser(null)}>
                    Change user
                  </Button>
                </div>
              ) : (
                <div className="max-h-40 divide-y overflow-y-auto rounded-md border">
                  {(userResults ?? []).length === 0 ? (
                    <p className="p-3 text-sm text-muted-foreground">
                      {userQuery ? "No users found." : "Search for a user to promote."}
                    </p>
                  ) : (
                    userResults!.map((u) => (
                      <button
                        key={u.id}
                        type="button"
                        className="block w-full px-3 py-2 text-left text-sm hover:bg-muted"
                        onClick={() => setSelectedUser(u)}
                      >
                        <span className="font-medium">@{u.username}</span>
                        <span className="ml-2 text-muted-foreground">{u.email}</span>
                        {u.role === "partner" && <Badge className="ml-2" variant="secondary">Partner</Badge>}
                      </button>
                    ))
                  )}
                </div>
              )}
            </TabsContent>

            <TabsContent value="new" className="mt-4 space-y-3">
              <Input placeholder="Full name" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
              <Input placeholder="Username" value={username} onChange={(e) => setUsername(e.target.value)} required />
              <Input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
              <Input
                type="password"
                placeholder="Password (optional — temp password if blank)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={8}
              />
            </TabsContent>
          </Tabs>

          <div className="space-y-3">
            <Input
              placeholder="Display name (optional)"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
            />
            <Input
              placeholder="Custom referral code (optional)"
              value={referralCode}
              onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              disabled={createPartner.isPending || (addMode === "existing" && !selectedUser)}
              onClick={() => createPartner.mutate()}
            >
              {createPartner.isPending ? "Creating…" : "Create partner"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(credentials)} onOpenChange={(open) => !open && setCredentials(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Partner login credentials</DialogTitle>
            <DialogDescription>
              Share these with the campus partner. They must set a new password on first sign-in.
            </DialogDescription>
          </DialogHeader>
          {credentials && (
            <div className="space-y-4 text-sm">
              <div>
                <p className="text-muted-foreground">Email</p>
                <div className="mt-1 flex gap-2">
                  <Input readOnly value={credentials.login_email} className="font-mono" />
                  <Button type="button" variant="outline" size="icon" onClick={() => copyText("Email", credentials.login_email)}>
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              {credentials.temporary_password && (
                <div>
                  <p className="text-muted-foreground">Temporary password</p>
                  <div className="mt-1 flex gap-2">
                    <Input readOnly value={credentials.temporary_password} className="font-mono" />
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={() => copyText("Password", credentials.temporary_password!)}
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
              <div>
                <p className="text-muted-foreground">Referral code</p>
                <p className="mt-1 font-mono">{credentials.partner.referral_code}</p>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button onClick={() => setCredentials(null)}>Done</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
