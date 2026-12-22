/**
 * Smoke regression for frozen APIs. Run with backend up: npm run test:regression
 */
const BASE = process.env.API_URL ?? "http://localhost:3011";

async function get(path) {
  const res = await fetch(`${BASE}${path}`);
  const body = await res.json().catch(() => ({}));
  return { status: res.status, body };
}

async function assertOk(name, fn) {
  try {
    await fn();
    console.log(`✓ ${name}`);
  } catch (err) {
    console.error(`✗ ${name}:`, err.message);
    process.exitCode = 1;
  }
}

await assertOk("health", async () => {
  const { status, body } = await get("/api/health");
  if (status !== 200 || !body.ok) throw new Error(`expected ok, got ${status}`);
});

await assertOk("platform status (no auth)", async () => {
  const { status, body } = await get("/api/platform/status");
  if (status !== 200 || !body.platform) throw new Error(`unexpected ${status}`);
});

await assertOk("public profile samkit", async () => {
  const { status, body } = await get("/api/public/profile/samkit");
  if (status !== 200 || !body.profile) throw new Error(`expected profile, got ${status}`);
});

await assertOk("platform referrals gated or auth required", async () => {
  const { status, body } = await get("/api/platform/referrals/me");
  if (status === 404 && body.error === "Feature not enabled") return;
  if (status === 401) return;
  throw new Error(`expected 404 gated or 401 auth, got ${status}`);
});

if (process.exitCode) {
  console.error("\nRegression failed.");
  process.exit(1);
}
console.log("\nRegression passed.");
