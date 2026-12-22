import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { api, refreshAccessToken, type User } from "@/lib/api";
import { clearSession, getRefreshToken, setSession } from "@/lib/auth-session";
import { ForcePasswordChangeModal } from "@/components/ForcePasswordChangeModal";
import { BRAND } from "@/lib/branding";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type AuthContextValue = {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (data: { fullName: string; username: string; email: string; password: string; referral_code?: string; template_id?: string }) => Promise<User>;
  /** Clears session and redirects to the homepage (no confirmation). */
  logout: () => Promise<void>;
  /** Opens a confirmation dialog before signing out. */
  requestLogout: () => void;
  refreshUser: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

async function signOutToHome() {
  const refreshToken = getRefreshToken();
  await api.post("/auth/logout", refreshToken ? { refreshToken } : {}).catch(() => {});
  clearSession();
  window.location.replace("/");
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  async function refreshUser() {
    try {
      const { data } = await api.get<User>("/users/profile");
      setUser(data);
    } catch {
      setUser(null);
    }
  }

  async function restoreSession() {
    try {
      const ok = await refreshAccessToken();
      if (!ok) {
        setUser(null);
        return;
      }
      await refreshUser();
    } catch {
      setUser(null);
    }
  }

  useEffect(() => {
    restoreSession().finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const onExpired = () => setUser(null);
    window.addEventListener("auth:session-expired", onExpired);
    return () => window.removeEventListener("auth:session-expired", onExpired);
  }, []);

  async function login(email: string, password: string) {
    const { data } = await api.post<{ accessToken: string; refreshToken: string; user: User }>("/auth/login", { email, password });
    setSession({ accessToken: data.accessToken, refreshToken: data.refreshToken });
    setUser(data.user);
    return data.user;
  }

  async function register(payload: { fullName: string; username: string; email: string; password: string; referral_code?: string; template_id?: string }) {
    const { data } = await api.post<{ accessToken: string; refreshToken: string; user: User }>("/auth/register", {
      fullName: payload.fullName,
      username: payload.username,
      email: payload.email,
      password: payload.password,
      ...(payload.referral_code ? { referral_code: payload.referral_code } : {}),
      ...(payload.template_id ? { template_id: payload.template_id } : {}),
    });
    setSession({ accessToken: data.accessToken, refreshToken: data.refreshToken });
    setUser(data.user);
    return data.user;
  }

  async function logout() {
    await signOutToHome();
  }

  function requestLogout() {
    setLogoutOpen(true);
  }

  async function confirmLogout() {
    setSigningOut(true);
    try {
      await signOutToHome();
    } catch {
      setSigningOut(false);
    }
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, requestLogout, refreshUser }}>
      {children}
      <ForcePasswordChangeModal />
      <Dialog open={logoutOpen} onOpenChange={(next) => !signingOut && setLogoutOpen(next)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Sign out?</DialogTitle>
            <DialogDescription>
              You&apos;ll be taken back to the {BRAND.name} homepage. You can sign in again anytime.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setLogoutOpen(false)} disabled={signingOut}>
              Cancel
            </Button>
            <Button onClick={confirmLogout} disabled={signingOut}>
              {signingOut ? "Signing out…" : "Sign out"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
