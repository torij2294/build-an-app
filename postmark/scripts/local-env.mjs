import { spawnSync } from "node:child_process";
import { existsSync, writeFileSync } from "node:fs";

if (existsSync(".env.local")) {
  console.error("Keeping your existing .env.local. Move it aside yourself before configuring a different backend.");
  process.exit(1);
}
const status = spawnSync("supabase", ["status", "-o", "json"], { encoding: "utf8" });
if (status.status !== 0) {
  console.error("Install the Supabase CLI, start Docker, then run supabase start in postmark/.");
  process.exit(1);
}
let settings;
try {
  settings = JSON.parse(status.stdout);
} catch {
  console.error("Could not read local Supabase status. Check your CLI version.");
  process.exit(1);
}
const { API_URL, PUBLISHABLE_KEY } = settings;
if (API_URL !== "http://127.0.0.1:55321" || !/^sb_publishable_[A-Za-z0-9_-]+$/.test(PUBLISHABLE_KEY ?? "")) {
  console.error("Expected the local Postmark API and a publishable key. Check supabase/config.toml and the CLI version.");
  process.exit(1);
}
writeFileSync(".env.local", "EXPO_PUBLIC_SUPABASE_URL=" + API_URL + "\nEXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=" + PUBLISHABLE_KEY + "\n", { flag: "wx", mode: 0o600 });
console.log("Wrote the local API address and publishable key. Start supabase functions serve in a second terminal.");
