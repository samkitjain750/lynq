import { useManageBusiness } from "@/contexts/ManageBusinessContext";

/** Scope React Query keys so partner and managed-business data never mix. */
export function useAdminQueryScope() {
  const { managedBusiness } = useManageBusiness();
  return managedBusiness?.business_user_id ?? "self";
}
