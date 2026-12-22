import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";

type ScrollState = {
  scrollToTop?: boolean;
  preserveScroll?: boolean;
};

function getSection(pathname: string): "admin" | "super-admin" | "marketing" | "public" {
  if (pathname.startsWith("/admin")) return "admin";
  if (pathname.startsWith("/super-admin")) return "super-admin";

  const marketingPaths = new Set([
    "/",
    "/login",
    "/register",
    "/forgot-password",
    "/templates",
    "/learn",
    "/pricing",
    "/terms",
    "/privacy",
    "/cookies",
    "/acceptable-use",
    "/contact",
  ]);

  if (marketingPaths.has(pathname)) return "marketing";
  return "public";
}

function scrollWindowToTop() {
  window.scrollTo({ top: 0, left: 0, behavior: "instant" });
}

export function ScrollToTop() {
  const location = useLocation();
  const { pathname } = location;
  const state = location.state as ScrollState | null;
  const prev = useRef({ pathname, section: getSection(pathname) });

  useEffect(() => {
    if (state?.preserveScroll) {
      prev.current = { pathname, section: getSection(pathname) };
      return;
    }

    if (state?.scrollToTop) {
      scrollWindowToTop();
      prev.current = { pathname, section: getSection(pathname) };
      return;
    }

    const section = getSection(pathname);
    const sectionChanged = section !== prev.current.section;
    const pathnameChanged = pathname !== prev.current.pathname;

    const shouldScroll =
      sectionChanged ||
      (section === "marketing" && pathnameChanged) ||
      (section === "public" && pathnameChanged);

    if (shouldScroll) {
      scrollWindowToTop();
    }

    prev.current = { pathname, section };
  }, [pathname, state?.preserveScroll, state?.scrollToTop]);

  return null;
}
