import fs from "node:fs";
import path from "node:path";
import { applyServerSupabaseEnvAliases } from "./supabase-env";

let loaded = false;

/**
 * Loads local .env into process.env on the server without overwriting
 * variables already provided by the hosting environment.
 */
export function ensureServerEnvLoaded(): void {
  if (loaded || typeof process === "undefined") return;
  loaded = true;
  try {
    const envPath = path.resolve(process.cwd(), ".env");
    if (fs.existsSync(envPath)) {
      const raw = fs.readFileSync(envPath, "utf8");
      for (const line of raw.split(/\r?\n/)) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith("#")) continue;
        const eq = trimmed.indexOf("=");
        if (eq <= 0) continue;
        const key = trimmed.slice(0, eq).trim();
        let val = trimmed.slice(eq + 1).trim();
        if (
          (val.startsWith('"') && val.endsWith('"')) ||
          (val.startsWith("'") && val.endsWith("'"))
        ) {
          val = val.slice(1, -1);
        }
        if (key && process.env[key] === undefined) {
          process.env[key] = val;
        }
      }
    }
  } catch {
    // Ignore missing or unreadable .env in production containers
  }
  applyServerSupabaseEnvAliases(process.env);
}

ensureServerEnvLoaded();
