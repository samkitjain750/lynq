import { useEffect } from "react";
import { loadGoogleFont } from "@/lib/google-fonts";

export function GoogleFontLoader({ family }: { family: string | null | undefined }) {
  useEffect(() => {
    if (family) loadGoogleFont(family);
  }, [family]);
  return null;
}
