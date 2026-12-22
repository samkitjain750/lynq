/** Public site hostname shown in profile URLs (e.g. ly-nq.it/username). */
export function publicSiteHost(): string {
  if (typeof window !== "undefined") return window.location.host;
  return import.meta.env.VITE_PUBLIC_SITE_HOST ?? "ly-nq.it";
}
