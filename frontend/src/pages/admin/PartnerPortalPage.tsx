import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import {
  type CommissionEntry,
  type CommissionSummary,
  type PartnerBusiness,
  type PartnerProfile,
  type ProvisionedBusiness,
  formatMoney,
} from "@/lib/platform";
import { usePlatformFeatures } from "@/contexts/PlatformFeaturesContext";
import { PlatformDisabled } from "@/components/admin/PlatformDisabled";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { Copy, Handshake, IndianRupee, KeyRound, Mail, Palette, Plus, Users } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAuth } from "@/contexts/AuthContext";
import { useManageBusiness } from "@/contexts/ManageBusinessContext";

export default function PartnerPortalPage() {
  const { isEnabled } = usePlatformFeatures();
  if (!isEnabled("partnerPortal")) return <PlatformDisabled feature="Partner Portal" />;
  return <PartnerPortalContent />;
}

function PartnerPortalContent() {
  const { user } = useAuth();
  const { startManage } = useManageBusiness();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [registering, setRegistering] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [adding, setAdding] = useState(false);
  const [businessName, setBusinessName] = useState("");
  const [businessUsername, setBusinessUsername] = useState("");
  const [businessEmail, setBusinessEmail] = useState("");
  const [credentials, setCredentials] = useState<ProvisionedBusiness | null>(null);
  const [emailTarget, setEmailTarget] = useState<PartnerBusiness | null>(null);
  const [emailDraft, setEmailDraft] = useState("");
  const [savingEmail, setSavingEmail] = useState(false);
  const [resettingPasswordFor, setResettingPasswordFor] = useState<string | null>(null);

  const { data: partner, isLoading, isError } = useQuery({
    queryKey: ["partner-me"],
    queryFn: async () => {
      try {
        return (await api.get<PartnerProfile>("/platform/referrals/me")).data;
      } catch {
        return null;
      }
    },
    retry: false,
  });

  const { data: businesses = [] } = useQuery({
    queryKey: ["partner-businesses"],
    queryFn: async () => (await api.get<{ businesses: PartnerBusiness[] }>("/platform/referrals/businesses")).data.businesses,
    enabled: Boolean(partner),
  });

  const { data: commissionData } = useQuery({
    queryKey: ["partner-commissions"],
    queryFn: async () =>
      (await api.get<{ commissions: CommissionEntry[]; summary: CommissionSummary }>("/platform/commissions")).data,
    enabled: Boolean(partner),
  });

  async function becomePartner() {
    setRegistering(true);
    try {
      await api.post("/platform/referrals/register");
      toast.success("Partner profile created");
      qc.invalidateQueries({ queryKey: ["partner-me"] });
    } catch (err) {
      toast.error((err as { response?: { data?: { error?: string } } }).response?.data?.error ?? "Setup failed");
    } finally {
      setRegistering(false);
    }
  }

  async function createBusiness(e: React.FormEvent) {
    e.preventDefault();
    setAdding(true);
    try {
      const { data } = await api.post<ProvisionedBusiness>("/platform/referrals/businesses", {
        fullName: businessName.trim(),
        username: businessUsername.trim(),
        email: businessEmail.trim(),
      });
      setCredentials(data);
      setAddOpen(false);
      setBusinessName("");
      setBusinessUsername("");
      setBusinessEmail("");
      qc.invalidateQueries({ queryKey: ["partner-businesses"] });
      qc.invalidateQueries({ queryKey: ["partner-me"] });
      toast.success("Business account created");
    } catch (err) {
      toast.error((err as { response?: { data?: { error?: string } } }).response?.data?.error ?? "Could not create account");
    } finally {
      setAdding(false);
    }
  }

  async function copyText(label: string, value: string) {
    await navigator.clipboard.writeText(value);
    toast.success(`${label} copied`);
  }

  function openBusinessDesign(b: PartnerBusiness) {
    startManage({
      business_user_id: b.business_user_id,
      username: b.username,
      display_name: b.display_name,
    });
    navigate("/admin/links");
  }

  function openChangeEmail(b: PartnerBusiness) {
    setEmailTarget(b);
    setEmailDraft(b.email);
  }

  async function saveBusinessEmail(e: React.FormEvent) {
    e.preventDefault();
    if (!emailTarget) return;
    setSavingEmail(true);
    try {
      await api.put(`/platform/referrals/businesses/${emailTarget.business_user_id}/email`, {
        email: emailDraft.trim(),
      });
      toast.success("Login email updated");
      setEmailTarget(null);
      qc.invalidateQueries({ queryKey: ["partner-businesses"] });
    } catch (err) {
      toast.error(
        (err as { response?: { data?: { error?: string } } }).response?.data?.error ??
          "Could not update email",
      );
    } finally {
      setSavingEmail(false);
    }
  }

  async function resetBusinessPassword(b: PartnerBusiness) {
    setResettingPasswordFor(b.business_user_id);
    try {
      const { data } = await api.post<ProvisionedBusiness>(
        `/platform/referrals/businesses/${b.business_user_id}/reset-password`,
      );
      setCredentials({
        user: {
          id: data.business_user_id ?? b.business_user_id,
          username: data.username ?? b.username,
          email: data.login_email,
          display_name: b.display_name,
        },
        login_email: data.login_email,
        temporary_password: data.temporary_password,
        profile_url: `${window.location.origin}/${data.username ?? b.username}`,
      });
      toast.success("New temporary password generated");
    } catch (err) {
      toast.error(
        (err as { response?: { data?: { error?: string } } }).response?.data?.error ??
          "Could not reset password",
      );
    } finally {
      setResettingPasswordFor(null);
    }
  }

  function openProvisionedDesign(data: ProvisionedBusiness) {
    startManage({
      business_user_id: data.user.id,
      username: data.user.username,
      display_name: data.user.display_name,
    });
    setCredentials(null);
    navigate("/admin/links");
  }

  if (isLoading) return <div className="h-64 animate-pulse rounded-xl bg-muted" />;

  if (!partner && (isError || !partner)) {
    return (
      <div>
        <h1 className="text-2xl font-bold">Partner Portal</h1>
        <p className="mt-1 text-muted-foreground">Refer businesses and earn commissions on signups.</p>
        <Card className="mt-8 p-8 text-center">
          <Handshake className="mx-auto h-10 w-10 text-brand" />
          <h2 className="mt-4 text-lg font-semibold">Become a Campus Partner</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Get a unique referral code to share with business owners. You&apos;ll see referred accounts here.
          </p>
          <Button className="mt-6 bg-brand text-brand-foreground" onClick={becomePartner} disabled={registering}>
            {registering ? "Setting up…" : "Activate partner profile"}
          </Button>
        </Card>
      </div>
    );
  }

  const referralUrl = `${window.location.origin}/register?ref=${partner!.referral_code}`;
  const summary = commissionData?.summary;

  async function copyCode() {
    await navigator.clipboard.writeText(partner!.referral_code);
    toast.success("Referral code copied");
  }

  async function copyLink() {
    await navigator.clipboard.writeText(referralUrl);
    toast.success("Referral link copied");
  }

  return (
    <div>
      <h1 className="text-2xl font-bold">Partner Portal</h1>
      <p className="mt-1 text-muted-foreground">Welcome, {user?.display_name ?? user?.username}</p>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <Card className="p-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Users className="h-4 w-4" /> Referred businesses
          </div>
          <p className="mt-2 text-2xl font-bold">{partner!.business_count ?? businesses.length}</p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <IndianRupee className="h-4 w-4" /> Pending commission
          </div>
          <p className="mt-2 text-2xl font-bold">{formatMoney(summary?.pending_cents ?? 0)}</p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <IndianRupee className="h-4 w-4" /> Total earned
          </div>
          <p className="mt-2 text-2xl font-bold">{formatMoney(summary?.total_cents ?? 0)}</p>
        </Card>
      </div>

      <Card className="mt-6 p-6">
        <h2 className="font-semibold">Your referral code</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          <Input readOnly value={partner!.referral_code} className="max-w-xs font-mono" />
          <Button variant="outline" onClick={copyCode}><Copy className="mr-1 h-4 w-4" /> Code</Button>
          <Button variant="outline" onClick={copyLink}><Copy className="mr-1 h-4 w-4" /> Link</Button>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">Share: {referralUrl}</p>
      </Card>

      <Tabs defaultValue="businesses" className="mt-8">
        <TabsList>
          <TabsTrigger value="businesses">Businesses ({businesses.length})</TabsTrigger>
          <TabsTrigger value="commissions">Commissions</TabsTrigger>
        </TabsList>
        <TabsContent value="businesses">
          <div className="mb-4 flex justify-end">
            <Button onClick={() => setAddOpen(true)}>
              <Plus className="mr-1 h-4 w-4" /> Add business
            </Button>
          </div>
          <Card className="divide-y">
            {businesses.length === 0 ? (
              <p className="p-6 text-sm text-muted-foreground">No referred businesses yet. Share your code to get started.</p>
            ) : (
              businesses.map((b) => (
                <div key={b.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <p className="font-medium">@{b.username}</p>
                    <p className="text-sm text-muted-foreground">{b.display_name ?? "—"}</p>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">{b.email}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs text-muted-foreground">{new Date(b.created_at).toLocaleDateString()}</span>
                    <Button variant="outline" size="sm" onClick={() => openChangeEmail(b)}>
                      <Mail className="mr-1 h-4 w-4" /> Change email
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => void resetBusinessPassword(b)}
                      disabled={resettingPasswordFor === b.business_user_id}
                    >
                      <KeyRound className="mr-1 h-4 w-4" />
                      {resettingPasswordFor === b.business_user_id ? "Resetting…" : "Reset password"}
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => openBusinessDesign(b)}>
                      <Palette className="mr-1 h-4 w-4" /> Design profile
                    </Button>
                  </div>
                </div>
              ))
            )}
          </Card>
        </TabsContent>
        <TabsContent value="commissions">
          <Card className="divide-y">
            {(commissionData?.commissions ?? []).length === 0 ? (
              <p className="p-6 text-sm text-muted-foreground">No commission entries yet.</p>
            ) : (
              commissionData!.commissions.map((c) => (
                <div key={c.id} className="flex items-center justify-between gap-4 p-4">
                  <div>
                    <p className="font-medium capitalize">{c.event_type.replace(/_/g, " ")}</p>
                    <p className="text-sm text-muted-foreground">{c.notes ?? new Date(c.created_at).toLocaleString()}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold">{formatMoney(c.amount_cents, c.currency)}</p>
                    <Badge variant={c.status === "paid" ? "default" : "secondary"}>{c.status}</Badge>
                  </div>
                </div>
              ))
            )}
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={createBusiness}>
            <DialogHeader>
              <DialogTitle>Add business account</DialogTitle>
              <DialogDescription>
                Create login credentials for a business. They must set a new password on first sign-in.
              </DialogDescription>
            </DialogHeader>
            <div className="mt-4 space-y-3">
              <div className="space-y-1.5">
                <label className="text-sm font-medium" htmlFor="biz-name">Business name</label>
                <Input
                  id="biz-name"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="Cafe on Campus"
                  required
                  minLength={2}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium" htmlFor="biz-username">Username</label>
                <Input
                  id="biz-username"
                  value={businessUsername}
                  onChange={(e) => setBusinessUsername(e.target.value)}
                  placeholder="cafe_campus"
                  required
                  pattern="[a-zA-Z0-9_]{3,30}"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium" htmlFor="biz-email">Login email</label>
                <Input
                  id="biz-email"
                  type="email"
                  value={businessEmail}
                  onChange={(e) => setBusinessEmail(e.target.value)}
                  placeholder="owner@cafe.com"
                  required
                />
              </div>
            </div>
            <DialogFooter className="mt-6">
              <Button type="button" variant="outline" onClick={() => setAddOpen(false)} disabled={adding}>
                Cancel
              </Button>
              <Button type="submit" disabled={adding}>
                {adding ? "Creating…" : "Create account"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(emailTarget)}
        onOpenChange={(open) => {
          if (!open) setEmailTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <form onSubmit={saveBusinessEmail}>
            <DialogHeader>
              <DialogTitle>Change login email</DialogTitle>
              <DialogDescription>
                Update @{emailTarget?.username}&apos;s sign-in email before they log in. Share the new
                address with the client.
              </DialogDescription>
            </DialogHeader>
            <div className="mt-4 space-y-1.5">
              <label className="text-sm font-medium" htmlFor="change-biz-email">
                Login email
              </label>
              <Input
                id="change-biz-email"
                type="email"
                value={emailDraft}
                onChange={(e) => setEmailDraft(e.target.value)}
                placeholder="owner@business.com"
                required
                autoFocus
              />
            </div>
            <DialogFooter className="mt-6">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEmailTarget(null)}
                disabled={savingEmail}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={savingEmail || !emailDraft.trim()}>
                {savingEmail ? "Saving…" : "Save email"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(credentials)} onOpenChange={(open) => !open && setCredentials(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>One-time login credentials</DialogTitle>
            <DialogDescription>
              Share these with the business owner now. The temporary password is shown only once.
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
              <div>
                <p className="text-muted-foreground">Temporary password</p>
                <div className="mt-1 flex gap-2">
                  <Input readOnly value={credentials.temporary_password} className="font-mono" />
                  <Button type="button" variant="outline" size="icon" onClick={() => copyText("Password", credentials.temporary_password)}>
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              <div>
                <p className="text-muted-foreground">Public profile</p>
                <p className="mt-1 break-all font-mono text-xs">{credentials.profile_url}</p>
              </div>
            </div>
          )}
          <DialogFooter className="gap-2 sm:gap-0">
            {credentials && (
              <Button type="button" variant="secondary" onClick={() => openProvisionedDesign(credentials)}>
                <Palette className="mr-1 h-4 w-4" /> Set up page now
              </Button>
            )}
            <Button onClick={() => setCredentials(null)}>Done</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
