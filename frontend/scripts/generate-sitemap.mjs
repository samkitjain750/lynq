/**
 * Writes dist/sitemap.xml with static marketing pages + public profiles from the API.
 */
import { writeFileSync, existsSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const dist = join(__dirname, "../dist");

const SITE_BASE = (process.env.SITEMAP_BASE_URL ?? "https://ly-nq.it").replace(/\/$/, "");
const API_BASE = (process.env.SITEMAP_API_URL ?? "https://api.ly-nq.it").replace(/\/$/, "");

const STATIC_ROUTES = [
  { path: "/", changefreq: "weekly", priority: "1.0" },
  { path: "/register", changefreq: "monthly", priority: "0.9" },
  { path: "/pricing", changefreq: "monthly", priority: "0.8" },
  { path: "/templates", changefreq: "monthly", priority: "0.8" },
  { path: "/learn", changefreq: "monthly", priority: "0.7" },
  { path: "/contact", changefreq: "monthly", priority: "0.6" },
  { path: "/login", changefreq: "monthly", priority: "0.5" },
  { path: "/terms", changefreq: "yearly", priority: "0.3" },
  { path: "/privacy", changefreq: "yearly", priority: "0.3" },
  { path: "/cookies", changefreq: "yearly", priority: "0.2" },
  { path: "/acceptable-use", changefreq: "yearly", priority: "0.2" },
];

function escapeXml(value) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function urlEntry(path, { changefreq, priority }) {
  const loc = `${SITE_BASE}${path.startsWith("/") ? path : `/${path}`}`;
  return `  <url>
    <loc>${escapeXml(loc)}</loc>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
  </url>`;
}

async function fetchDynamicRoutes() {
  try {
    const res = await fetch(`${API_BASE}/api/public/spa-routes`, {
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) {
      console.warn(`generate-sitemap: API ${res.status} — static routes only`);
      return { profiles: [], linkPaths: [] };
    }
    return await res.json();
  } catch (err) {
    console.warn("generate-sitemap: could not fetch profiles — static routes only", err);
    return { profiles: [], linkPaths: [] };
  }
}

async function main() {
  if (!existsSync(dist)) {
    console.error("generate-sitemap: dist/ not found — run vite build first");
    process.exit(1);
  }

  const { profiles = [], linkPaths = [] } = await fetchDynamicRoutes();
  const entries = STATIC_ROUTES.map((route) => urlEntry(route.path, route));

  for (const username of profiles) {
    if (!username || !/^[a-zA-Z0-9_]{3,30}$/.test(username)) continue;
    entries.push(
      urlEntry(`/${encodeURIComponent(username)}`, { changefreq: "weekly", priority: "0.7" }),
    );
  }

  for (const { username, slug } of linkPaths) {
    if (!username || !slug) continue;
    if (!/^[a-zA-Z0-9_]{3,30}$/.test(username)) continue;
    entries.push(
      urlEntry(`/${encodeURIComponent(username)}/${encodeURIComponent(slug)}`, {
        changefreq: "weekly",
        priority: "0.6",
      }),
    );
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.join("\n")}
</urlset>
`;

  writeFileSync(join(dist, "sitemap.xml"), xml, "utf8");
  console.log(
    `generate-sitemap: wrote sitemap.xml (${STATIC_ROUTES.length} static + ${profiles.length} profiles + ${linkPaths.length} links)`,
  );
}

main();
