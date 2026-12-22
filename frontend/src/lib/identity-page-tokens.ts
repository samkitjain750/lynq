/** Identity page design tokens — WCAG AA contrast on #F8FAFC / white */
export const IP = {
  heading: "#0F172A",
  body: "#334155",
  muted: "#64748B",
  link: "#6D4AFF",
  bg: "#F8FAFC",
  dark: "#0B1020",
} as const;

export const IP_TYPE = {
  hero: "text-[clamp(2.5rem,5vw,4rem)] font-bold leading-[1.1] tracking-tight",
  section: "text-[clamp(2rem,3.5vw,2.5rem)] font-bold leading-[1.2] tracking-tight",
  card: "text-2xl font-bold leading-[1.3] tracking-tight",
  body: "text-base leading-[1.6]",
  feature: "text-[15px] leading-[1.6]",
  eyebrow: "text-xs font-semibold uppercase tracking-[0.2em]",
} as const;

export const IP_SPACE = {
  section: "py-16 sm:py-20 lg:py-24 xl:py-[120px]",
  card: "p-5 sm:p-6 lg:p-8",
  grid: "gap-5 sm:gap-6 lg:gap-8",
} as const;
