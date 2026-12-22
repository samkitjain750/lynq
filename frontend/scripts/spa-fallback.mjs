/**
 * Post-build helpers for static hosting.
 * Client routes are handled by nginx try_files (deploy/lynq-spa.conf) — no per-route folders.
 */
import { copyFileSync, existsSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";
import { execSync } from "child_process";

const __dirname = dirname(fileURLToPath(import.meta.url));
const dist = join(__dirname, "../dist");
const index = join(dist, "index.html");

if (!existsSync(index)) {
  console.error("spa-fallback: dist/index.html not found — run vite build first");
  process.exit(1);
}

const iconScript = join(__dirname, "generate-favicons.mjs");
execSync(`node "${iconScript}"`, { stdio: "inherit" });

const sitemapScript = join(__dirname, "generate-sitemap.mjs");
execSync(`node "${sitemapScript}"`, { stdio: "inherit" });

copyFileSync(index, join(dist, "404.html"));
copyFileSync(index, join(dist, "200.html"));

console.log("spa-fallback: wrote 404.html, 200.html (nginx try_files handles routes)");
