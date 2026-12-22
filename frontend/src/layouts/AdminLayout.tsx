import { Outlet } from "react-router-dom";
import { AdminShell } from "@/components/AdminShell";
import { ManageBusinessProvider } from "@/contexts/ManageBusinessContext";

export function AdminLayout() {
  return (
    <ManageBusinessProvider>
      <AdminShell>
        <Outlet />
      </AdminShell>
    </ManageBusinessProvider>
  );
}
