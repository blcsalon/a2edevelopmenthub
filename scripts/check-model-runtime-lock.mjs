import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const lock = JSON.parse(readFileSync(new URL("../model-runtime-lock.json", import.meta.url), "utf8"));
const failures = [];

function listRegistryTsFiles(dir = "src/lib/registry") {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.posix.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listRegistryTsFiles(full));
    else if (entry.name.endsWith(".ts")) out.push(full);
  }
  return out;
}

function gitBlobHash(filePath) {
  const content = readFileSync(filePath);
  const header = Buffer.from(`blob ${content.length}\0`, "utf8");
  return createHash("sha1").update(header).update(content).digest("hex");
}

if (lock.version !== 2) {
  failures.push(`unsupported lock manifest version: ${lock.version}`);
}

const requiredFiles = [
  "src/components/ModelNode.tsx",
  "src/lib/engine.ts",
  "src/lib/build.ts",
  "src/lib/quote.ts",
  "src/lib/providerPricing.ts",
  "src/lib/registry/index.ts",
  "src/lib/registry/video.ts",
  "src/lib/registry/image.ts",
  "src/lib/registry/audio-tools.ts",
  "src/lib/registry/helpers.ts",
  "src/lib/api.ts",
  "src/lib/providers.ts",
  "src/lib/happyWanStart.ts",
  "src/lib/batch.ts",
  "src/lib/a2eCreditPricing.ts",
  "src/lib/usdPricing.ts",
  "src/lib/keyProfiles.ts",
  "src/lib/media.ts",
  "src/lib/duration.ts",
  "src/lib/videoDurations.ts",
  "src/lib/store.ts",
  "src/lib/types.ts"
];

let trackedRegistryFiles = [];
try {
  trackedRegistryFiles = execFileSync("git", ["ls-files", "-z", "--", "src/lib/registry"], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  }).split("\0").filter((p) => p.endsWith(".ts"));
} catch {
  try {
    trackedRegistryFiles = listRegistryTsFiles("src/lib/registry");
  } catch {
    failures.push("unable to enumerate tracked registry files");
  }
}

const lockedPaths = new Set(Object.keys(lock.files ?? {}));
for (const p of [...requiredFiles, ...trackedRegistryFiles]) {
  if (!lockedPaths.has(p)) failures.push(`${p}: runtime file is not protected by the lock manifest`);
}

for (const [p, expected] of Object.entries(lock.files ?? {})) {
  let actual;
  try {
    actual = execFileSync("git", ["hash-object", "--", p], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    try {
      actual = gitBlobHash(p);
    } catch {
      failures.push(`${p}: missing or not readable in the checkout`);
      continue;
    }
  }
  if (actual !== expected) failures.push(`${p}: protected model-runtime file changed`);
}

if (failures.length) {
  console.error("MODEL RUNTIME CORE LOCK FAILED");
  console.error("A protected runtime contract changed or the protection manifest is incomplete.");
  console.error("For an intentional change: add contract tests, obtain owner review, and deliberately refresh the lock.");
  for (const failure of failures) console.error(` - ${failure}`);
  process.exit(1);
}

console.log(`Model runtime core lock passed (${lockedPaths.size} protected files; all tracked registry TypeScript files covered).`);
