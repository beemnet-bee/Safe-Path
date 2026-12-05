/**
 * Wait until the local API (scripts/dev-server.mts on :8787) is healthy,
 * then exit 0 so `npm run dev` can launch Vite without the frontend proxy
 * hitting a not-yet-started backend. Used by the `dev` npm script.
 */
const url = "http://127.0.0.1:8787/api/health";
const deadline = Date.now() + 60_000;

while (Date.now() < deadline) {
  try {
    const res = await fetch(url);
    if (res.ok) process.exit(0);
  } catch {
    /* API not up yet — retry */
  }
  await new Promise((r) => setTimeout(r, 300));
}

console.error("[wait-api] API did not become healthy within 60s — check the [api] log output");
process.exit(1);
