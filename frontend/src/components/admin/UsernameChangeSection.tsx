import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { api, type User } from "@/lib/api";
import { toast } from "sonner";
import { Clock } from "lucide-react";

const USERNAME_RE = /^[a-zA-Z0-9_]{3,30}$/;

export type UsernameChangeProfile = Pick<
  User,
  "username" | "can_change_username" | "username_change_available_at"
>;

function cooldownMessage(availableAt: string | null | undefined): string {
  if (!availableAt) return "You cannot change your username right now.";
  const ms = new Date(availableAt).getTime() - Date.now();
  if (ms <= 0) return "You cannot change your username right now.";
  const days = Math.ceil(ms / (24 * 60 * 60 * 1000));
  if (days === 1) return "You can change your username again in 1 day.";
  return `You can change your username again in ${days} days.`;
}

function formatAvailableDate(availableAt: string | null | undefined): string | null {
  if (!availableAt) return null;
  const date = new Date(availableAt);
  if (date.getTime() <= Date.now()) return null;
  return date.toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" });
}

type Props = {
  profile: UsernameChangeProfile;
  onUpdated: (user: User) => void;
  /** Inline field layout for Profile page */
  compact?: boolean;
};

export function UsernameChangeSection({ profile, onUpdated, compact }: Props) {
  const [username, setUsername] = useState(profile.username);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setUsername(profile.username);
  }, [profile.username]);

  const canChange = profile.can_change_username !== false;
  const availableDate = formatAvailableDate(profile.username_change_available_at);

  async function save() {
    const next = username.trim();
    if (!USERNAME_RE.test(next)) {
      toast.error("Username must be 3–30 letters, numbers, or underscores");
      return;
    }
    if (next === profile.username) return;
    setSaving(true);
    try {
      const { data } = await api.put<User>("/users/username", { username: next });
      onUpdated(data);
      toast.success("Username updated");
    } catch (err) {
      toast.error((err as { response?: { data?: { error?: string } } }).response?.data?.error ?? "Update failed");
    } finally {
      setSaving(false);
    }
  }

  if (compact) {
    return (
      <div className="space-y-1.5">
        <Label>Username</Label>
        {canChange ? (
          <>
            <div className="flex gap-2">
              <Input
                value={username}
                onChange={(e) => setUsername(e.target.value.replace(/\s/g, ""))}
                autoComplete="username"
                spellCheck={false}
              />
              <Button
                type="button"
                variant="outline"
                onClick={save}
                disabled={saving || username.trim() === profile.username}
              >
                {saving ? "Saving…" : "Update"}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Your public link is <span className="font-medium text-foreground">/@{username || profile.username}</span>.
              Usernames can be changed once every 14 days.
            </p>
          </>
        ) : (
          <>
            <Input value={profile.username} disabled />
            <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
              <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>
                {cooldownMessage(profile.username_change_available_at)}
                {availableDate ? ` Available again on ${availableDate}.` : null}
              </span>
            </p>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {canChange ? (
        <>
          <div className="flex gap-2">
            <Input
              value={username}
              onChange={(e) => setUsername(e.target.value.replace(/\s/g, ""))}
              placeholder="your_username"
              autoComplete="username"
              spellCheck={false}
            />
            <Button onClick={save} disabled={saving || username.trim() === profile.username}>
              {saving ? "Saving…" : "Update"}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            Current: <span className="font-medium text-foreground">@{profile.username}</span>. Your public page moves
            with your username. You can change it once every 14 days, like Instagram.
          </p>
        </>
      ) : (
        <>
          <Input value={profile.username} disabled />
          <p className="flex items-start gap-2 rounded-lg border border-amber-200/80 bg-amber-50/80 px-3 py-2.5 text-sm text-amber-950 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-100">
            <Clock className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              {cooldownMessage(profile.username_change_available_at)}
              {availableDate ? ` You can change it again on ${availableDate}.` : null}
            </span>
          </p>
        </>
      )}
    </div>
  );
}
