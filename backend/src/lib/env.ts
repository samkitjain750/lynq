/** Validates required secrets in production — call before listen(). */
export function assertProductionEnv() {
  if (process.env.NODE_ENV !== "production") return;

  const missing: string[] = [];
  if (!process.env.JWT_ACCESS_SECRET?.trim()) missing.push("JWT_ACCESS_SECRET");
  if (!process.env.DATABASE_URL?.trim()) missing.push("DATABASE_URL");
  if (!process.env.FRONTEND_URL?.trim()) missing.push("FRONTEND_URL");

  if (missing.length > 0) {
    console.error(`FATAL: Missing required env in production: ${missing.join(", ")}`);
    process.exit(1);
  }

  if (process.env.JWT_ACCESS_SECRET === "dev-access-secret") {
    console.error("FATAL: JWT_ACCESS_SECRET must not use the dev default in production");
    process.exit(1);
  }
}

export function getAccessSecret(): string {
  const secret = process.env.JWT_ACCESS_SECRET;
  if (secret?.trim()) return secret.trim();
  if (process.env.NODE_ENV === "production") {
    throw new Error("JWT_ACCESS_SECRET is not configured");
  }
  return "dev-access-secret";
}

export function getDatabaseUrl(): string {
  const url = process.env.DATABASE_URL;
  if (url?.trim()) return url.trim();
  if (process.env.NODE_ENV === "production") {
    throw new Error("DATABASE_URL is not configured");
  }
  return "mysql://root:password@localhost:3306/lynq";
}
