import { useAuth } from "@/contexts/AuthContext";

/** @deprecated Use useAuth().requestLogout() — confirmation dialog lives in AuthProvider. */
export function useConfirmLogout() {
  const { requestLogout } = useAuth();
  return {
    openLogoutConfirm: requestLogout,
    logoutDialog: null,
  };
}
