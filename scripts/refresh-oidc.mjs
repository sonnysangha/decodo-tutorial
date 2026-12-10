// Refreshes VERCEL_OIDC_TOKEN in .env.local without touching other keys (like DECODO_AUTH_TOKEN).
// The token powers eve's AI Gateway calls and expires after about 12 hours.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const dir = mkdtempSync(path.join(tmpdir(), "oidc-"));
const pulled = path.join(dir, ".env.pulled");
try {
  execFileSync("vercel", ["env", "pull", pulled, "--yes", "--environment", "development"], { stdio: "inherit" });
  const line = readFileSync(pulled, "utf8").split("\n").find((l) => l.startsWith("VERCEL_OIDC_TOKEN="));
  if (!line) throw new Error("vercel env pull returned no VERCEL_OIDC_TOKEN. Is the project linked (vercel link)?");

  const target = ".env.local";
  const lines = existsSync(target) ? readFileSync(target, "utf8").split("\n").filter((l) => !l.startsWith("VERCEL_OIDC_TOKEN=")) : [];
  while (lines.length && lines.at(-1) === "") lines.pop();
  writeFileSync(target, [...lines, line, ""].join("\n"), { mode: 0o600 });
  console.log("Refreshed VERCEL_OIDC_TOKEN in .env.local");
} finally {
  rmSync(dir, { recursive: true, force: true });
}
