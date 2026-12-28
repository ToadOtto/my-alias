#!/usr/bin/env node
/**
 * Seeds Cloudflare D1 (local or remote) with migrations and SQL word batches.
 *
 * Usage:
 *   node scripts/words/seed-d1.mjs --local
 *   node scripts/words/seed-d1.mjs --remote
 *   node scripts/words/seed-d1.mjs --local --db alias-words
 */

import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "../..");
const WORKER_DIR = path.join(ROOT_DIR, "apps", "worker");
const BATCH_DIR = path.join(WORKER_DIR, "seed", "batches");

const argv = process.argv.slice(2);
const isRemote = argv.includes("--remote");
const targetFlag = isRemote ? "--remote" : "--local";
const dbIdx = argv.indexOf("--db");
const dbName = dbIdx >= 0 && argv[dbIdx + 1] ? argv[dbIdx + 1] : "alias-words";

const isWin = process.platform === "win32";
const npxBin = isWin ? "npx.cmd" : "npx";

function runWrangler(args) {
  execFileSync(npxBin, ["wrangler", ...args], {
    cwd: WORKER_DIR,
    stdio: "inherit",
    shell: isWin,
  });
}

if (!fs.existsSync(BATCH_DIR)) {
  console.error(
    `Missing SQL batches in ${path.relative(ROOT_DIR, BATCH_DIR)}. Run "npm run words:batches" or "npm run words:build" first.`
  );
  process.exit(1);
}

const files = fs
  .readdirSync(BATCH_DIR)
  .filter((f) => f.endsWith(".sql"))
  .sort();

if (files.length === 0) {
  console.error("No .sql files found in apps/worker/seed/batches.");
  process.exit(1);
}

console.log(`Applying D1 migrations to "${dbName}" (${targetFlag})...`);
runWrangler(["d1", "migrations", "apply", dbName, targetFlag]);

console.log(`Executing ${files.length} SQL batch files...`);
for (let i = 0; i < files.length; i++) {
  const file = files[i];
  const relPath = path.join("seed", "batches", file);
  console.log(`[${i + 1}/${files.length}] ${file}`);
  execFileSync(
    npxBin,
    ["wrangler", "d1", "execute", dbName, targetFlag, `--file=${relPath}`, "--yes"],
    {
      cwd: WORKER_DIR,
      stdio: "inherit",
      shell: isWin,
    }
  );
}

console.log("Verifying row counts...");
const verifyQuery = "SELECT lang, COUNT(*) AS total_words FROM words GROUP BY lang ORDER BY lang;";
runWrangler([
  "d1",
  "execute",
  dbName,
  targetFlag,
  "--command",
  isWin ? `"${verifyQuery}"` : verifyQuery,
]);
console.log("D1 seeding complete!");
