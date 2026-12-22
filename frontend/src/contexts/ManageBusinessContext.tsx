import { createContext, useContext, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  readManagedBusiness,
  writeManagedBusiness,
  type ManagedBusiness,
} from "@/lib/manage-business-session";

const MANAGE_QUERY_KEYS = [
  "links",
  "my-profile",
  "socials",
  "socials-preview",
  "my-theme",
  "profile-sections",
  "saved-themes",
  "analytics",
  "qr-assets",
] as const;

type ManageBusinessContextValue = {
  managedBusiness: ManagedBusiness | null;
  isManaging: boolean;
  startManage: (business: ManagedBusiness) => void;
  stopManage: () => void;
  updateManagedUsername: (username: string) => void;
};

const ManageBusinessContext = createContext<ManageBusinessContextValue | null>(null);

export function ManageBusinessProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const [managedBusiness, setManagedBusiness] = useState<ManagedBusiness | null>(() => readManagedBusiness());

  function invalidatePageQueries() {
    for (const key of MANAGE_QUERY_KEYS) {
      qc.removeQueries({ queryKey: [key] });
    }
  }

  function startManage(business: ManagedBusiness) {
    writeManagedBusiness(business);
    setManagedBusiness(business);
    invalidatePageQueries();
  }

  function stopManage() {
    writeManagedBusiness(null);
    setManagedBusiness(null);
    invalidatePageQueries();
  }

  function updateManagedUsername(username: string) {
    setManagedBusiness((prev) => {
      if (!prev) return prev;
      const next = { ...prev, username };
      writeManagedBusiness(next);
      return next;
    });
  }

  return (
    <ManageBusinessContext.Provider
      value={{
        managedBusiness,
        isManaging: Boolean(managedBusiness),
        startManage,
        stopManage,
        updateManagedUsername,
      }}
    >
      {children}
    </ManageBusinessContext.Provider>
  );
}

export function useManageBusiness() {
  const ctx = useContext(ManageBusinessContext);
  if (!ctx) {
    throw new Error("useManageBusiness must be used within ManageBusinessProvider");
  }
  return ctx;
}
