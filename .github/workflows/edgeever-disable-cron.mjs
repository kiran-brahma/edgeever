import { readFileSync, writeFileSync } from "node:fs";

// Fork-local deployment helper for a free-account Cloudflare Worker without
// Cron Triggers. It runs as the Workers Builds build command before
// `npx wrangler deploy`; the updater preserves everything under
// `.github/workflows/`, so this helper survives future upstream syncs.

const target = "scripts/run-wrangler.mjs";
const source = readFileSync(target, "utf8");
const startMarker = "settings.triggers = addSchedules(settings.triggers, settings.vars);";
const endMarker = "config = stringifyToml(settings);";
const start = source.indexOf(startMarker);
const end = start === -1 ? -1 : source.indexOf(endMarker, start + startMarker.length);

if (start === -1 || end === -1) {
  throw new Error(
    `Cannot disable cron triggers: expected marker block not found in ${target}. ` +
      "Review the upstream deployment script and update .github/workflows/edgeever-disable-cron.mjs.",
  );
}

const replacement = [
  "// EdgeEver free-account deployment: omit automatically generated Cron Triggers.",
  "if (settings.triggers) delete settings.triggers.crons;",
  "for (const environment of Object.values(settings.env ?? {})) {",
  "  if (environment.triggers) delete environment.triggers.crons;",
  "}",
].join("\n");

const patched =
  source.slice(0, start) +
  replacement +
  "\n" +
  source.slice(end);
writeFileSync(target, patched);
console.log("[edgeever-no-cron] Removed automatically generated Cron Triggers from this build.");
