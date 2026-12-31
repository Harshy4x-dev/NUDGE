import { access, readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const required = ["index.html", "auth.html", "auth.js", "app 2.js", "style 2.css"];
const errors = [];

for (const file of required) {
  try {
    await access(path.join(root, file));
  } catch {
    errors.push(`Missing required application file: ${file}`);
  }
}

for (const file of ["index.html", "auth.html"]) {
  try {
    const html = await readFile(path.join(root, file), "utf8");
    if (!html.includes('href="style 2.css"')) errors.push(`${file} does not load the existing stylesheet`);
  } catch {}
}

const checks = [
  ["auth.js", ["--check", "auth.js"]],
  ["app 2.js", ["--check", "app 2.js"]]
];

for (const [label, args] of checks) {
  const result = spawnSync(process.execPath, args, { cwd: root, encoding: "utf8" });
  if (result.status !== 0) errors.push(`JavaScript syntax check failed for ${label}: ${result.stderr || result.stdout}`);
}

if (errors.length) {
  for (const error of errors) console.error(`✗ ${error}`);
  process.exit(1);
}

console.log("NUDGE static build checks passed.");
console.log("Verified entry pages, stylesheet references, required assets and JavaScript syntax.");
console.log("Note: this validates the static prototype only; it does not certify backend or production readiness.");
