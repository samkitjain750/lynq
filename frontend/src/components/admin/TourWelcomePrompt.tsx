import { useEffect } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { TOUR_PROMPT_DISMISSED_KEY } from "@/lib/onboarding-tutorial";

/** Auto-starts the Meta-style welcome coachmark on first admin visit. */
export function TourWelcomePrompt() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    if (searchParams.get("tour") === "1") return;
    if (!location.pathname.startsWith("/admin")) return;

    const welcome = searchParams.get("welcome") === "1";
    const dismissed = localStorage.getItem(TOUR_PROMPT_DISMISSED_KEY) === "1";
    if (!welcome && dismissed) return;

    const timer = window.setTimeout(() => {
      navigate("/admin/links?tour=1&step=welcome", { replace: true });
    }, 600);

    return () => window.clearTimeout(timer);
  }, [location.pathname, navigate, searchParams]);

  return null;
}
