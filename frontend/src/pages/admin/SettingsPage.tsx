import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { UsernameChangeSection } from "@/components/admin/UsernameChangeSection";
import { startAdminGuidedTour } from "@/hooks/useAdminGuidedTour";
import { Eye, EyeOff, Compass } from "lucide-react";

export default function SettingsPage() {
  const { user, logout, refreshUser } = useAuth();
  const [email, setEmail] = useState("");
  const [currentPw, setCurrentPw] = useState("");
  const [pw, setPw] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [domain, setDomain] = useState("");

  useEffect(() => {
    if (user?.email) setEmail(user.email);
    if (user?.custom_domain) setDomain(user.custom_domain);
  }, [user?.email, user?.custom_domain]);

  async function changeEmail() {
    if (!email) return;
    try {
      await api.put("/users/email", { email });
      await refreshUser();
      toast.success("Email saved");
    } catch (err) {
      toast.error((err as { response?: { data?: { error?: string } } }).response?.data?.error ?? "Update failed");
    }
  }

  async function changePassword() {
    if (!currentPw) return toast.error("Enter your current password");
    if (!pw) return toast.error("Enter a new password");
    if (pw.length < 8) return toast.error("Min 8 chars");
    try {
      await api.put("/users/password", { current_password: currentPw, password: pw });
      setCurrentPw("");
      setPw("");
      setShowPw(false);
      toast.success("Password saved — sign in again on other devices");
    } catch (err) {
      toast.error((err as { response?: { data?: { error?: string } } }).response?.data?.error ?? "Update failed");
    }
  }

  async function exportData() {
    const { data } = await api.get("/users/export");
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "lynq-export.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  async function deleteAccount() {
    if (!confirm("Delete your account? This cannot be undone.")) return;
    await api.delete("/users/account");
    toast.success("Account deleted");
    await logout();
  }

  return (
    <div>
      <h1 className="mb-6 text-3xl font-bold tracking-tight">Settings</h1>
      <div className="space-y-6">
        <Card className="p-6">
          <h2 className="mb-1 text-lg font-semibold">Help</h2>
          <p className="mb-4 text-sm text-muted-foreground">
            New to LYNQ? Take the interactive product tour anytime.
          </p>
          <Button variant="outline" asChild>
            <Link to={startAdminGuidedTour()}>
              <Compass className="mr-2 h-4 w-4" />
              Take product tour
            </Link>
          </Button>
        </Card>
        <Card className="p-6">
          <h2 className="mb-4 text-lg font-semibold">Change username</h2>
          {user ? (
            <UsernameChangeSection
              profile={user}
              onUpdated={async () => {
                await refreshUser();
              }}
            />
          ) : null}
        </Card>
        <Card className="p-6">
          <h2 className="mb-4 text-lg font-semibold">Change email</h2>
          <div className="flex gap-2">
            <Input
              type="email"
              placeholder="you@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <Button onClick={changeEmail}>Update</Button>
          </div>
        </Card>
        <Card className="p-6">
          <h2 className="mb-4 text-lg font-semibold">Change password</h2>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Current password</label>
              <Input
                type="password"
                placeholder="Enter current password"
                value={currentPw}
                onChange={(e) => setCurrentPw(e.target.value)}
                autoComplete="current-password"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">New password</label>
              <div className="flex gap-2">
                <div className="relative min-w-0 flex-1">
                  <Input
                    type={showPw ? "text" : "password"}
                    placeholder="Enter new password"
                    minLength={8}
                    value={pw}
                    onChange={(e) => setPw(e.target.value)}
                    className="pr-10"
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((v) => !v)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-muted-foreground transition hover:bg-muted hover:text-foreground"
                    aria-label={showPw ? "Hide password" : "Show password"}
                  >
                    {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <Button onClick={changePassword}>Update</Button>
              </div>
            </div>
          </div>
        </Card>
        <Card className="p-6">
          <h2 className="mb-4 text-lg font-semibold">Custom domain</h2>
          <div className="flex gap-2">
            <Input placeholder="your-domain.com" value={domain} onChange={(e) => setDomain(e.target.value)} />
            <Button variant="outline" disabled title="Custom domains require Pro">Connect</Button>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Available on the Pro plan.</p>
        </Card>
        <Card className="p-6">
          <h2 className="mb-4 text-lg font-semibold">Privacy & data</h2>
          <Button variant="outline" onClick={exportData}>Export data</Button>
        </Card>
        <Card className="border-destructive/50 p-6">
          <h2 className="mb-2 text-lg font-semibold text-destructive">Danger zone</h2>
          <p className="mb-4 text-sm text-muted-foreground">Permanently delete your account and all your data.</p>
          <Button variant="destructive" onClick={deleteAccount}>Delete account</Button>
        </Card>
      </div>
    </div>
  );
}
