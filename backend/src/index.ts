import "dotenv/config";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import path from "path";
import { fileURLToPath } from "url";
import { ZodError } from "zod";
import authRoutes from "./routes/auth.js";
import userRoutes from "./routes/users.js";
import linkRoutes from "./routes/links.js";
import themeRoutes from "./routes/themes.js";
import sectionRoutes from "./routes/sections.js";
import socialRoutes from "./routes/socials.js";
import analyticsRoutes from "./routes/analytics.js";
import publicRoutes from "./routes/public.js";
import uploadRoutes from "./routes/upload.js";
import platformRoutes from "./routes/platform/index.js";
import { BRAND } from "./lib/brand.js";
import { assertProductionEnv } from "./lib/env.js";
import { apiLimiter } from "./lib/rate-limit.js";

assertProductionEnv();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT ?? 3011);
const uploadDir = process.env.UPLOAD_DIR ?? path.join(__dirname, "../uploads");

app.set("trust proxy", 1);

app.use(
  helmet({
    // JSON API — do not emit a document CSP (nonce + script-src-attr: none
    // would block the SPA / Maps embed if these headers ever leak to HTML).
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: { policy: "cross-origin" },
  }),
);
app.use(
  cors({
    origin: process.env.FRONTEND_URL ?? "http://localhost:5173",
    credentials: true,
  }),
);
/** QR design snapshots can include a base64 logo (up to ~2.5MB in schema). */
app.use(express.json({ limit: "5mb" }));
app.use(cookieParser());
app.use("/api", apiLimiter);
app.use("/uploads", express.static(uploadDir, { dotfiles: "deny", index: false }));

const health = (_req: express.Request, res: express.Response) => res.json({ ok: true });

app.get("/api/health", health);
app.get("/health", health);
app.get("/", (_req, res) => {
  res.json({ ok: true, service: BRAND.apiService, health: "/api/health" });
});

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/links", linkRoutes);
app.use("/api/themes", themeRoutes);
app.use("/api/sections", sectionRoutes);
app.use("/api/socials", socialRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/public", publicRoutes);
app.use("/api/upload", uploadRoutes);
app.use("/api/platform", platformRoutes);

app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (err instanceof ZodError) {
    const issue = err.issues[0];
    const path = issue?.path?.length ? `${issue.path.join(".")}: ` : "";
    res.status(400).json({ error: `${path}${issue?.message ?? "Invalid request"}` });
    return;
  }
  const status = (err as { status?: number; statusCode?: number; type?: string }).status
    ?? (err as { statusCode?: number }).statusCode
    ?? ((err as { type?: string }).type === "entity.too.large" ? 413 : undefined);
  if (status === 413 || /request entity too large/i.test(err.message ?? "")) {
    res.status(413).json({
      error: "Request too large — try a smaller logo image (under ~2MB).",
    });
    return;
  }
  console.error(err);
  const message = err.message ?? "Internal server error";
  const isUploadClientError = /upload|no file uploaded|invalid file|file type|file size/i.test(message);
  res.status(isUploadClientError ? 400 : 500).json({ error: message });
});

app.listen(PORT, () => {
  console.log(`${BRAND.name} API running on http://localhost:${PORT}`);
});
