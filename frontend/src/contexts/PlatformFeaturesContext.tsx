import { createContext, useContext, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { PlatformFeature } from "@/lib/platform";

type PlatformStatus = {
  platform: string;
  enabled_features: PlatformFeature[];
};

const PlatformFeaturesContext = createContext<PlatformStatus | null>(null);

export function PlatformFeaturesProvider({ children }: { children: ReactNode }) {
  const { data } = useQuery({
    queryKey: ["platform-status"],
    queryFn: async () => (await api.get<PlatformStatus>("/platform/status")).data,
    staleTime: 60_000,
  });

  return (
    <PlatformFeaturesContext.Provider value={data ?? { platform: "lynq", enabled_features: [] }}>
      {children}
    </PlatformFeaturesContext.Provider>
  );
}

export function usePlatformFeatures() {
  const ctx = useContext(PlatformFeaturesContext);
  if (!ctx) {
    return { enabled: [] as PlatformFeature[], isEnabled: () => false };
  }
  return {
    enabled: ctx.enabled_features,
    isEnabled: (flag: PlatformFeature) => ctx.enabled_features.includes(flag),
  };
}
