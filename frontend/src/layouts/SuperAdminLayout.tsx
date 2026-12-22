import { Outlet } from "react-router-dom";
import { SuperAdminShell } from "@/components/SuperAdminShell";

export function SuperAdminLayout() {
  return (
    <SuperAdminShell>
      <Outlet />
    </SuperAdminShell>
  );
}
