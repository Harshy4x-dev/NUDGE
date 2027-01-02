import { access, readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import path from "node:path";
const root = process.cwd();
const required = ["public/index.html", "public/auth.html", "public/invite.html", "public/workspaces.html", "public/assets"];
const errors = [];
for (const file of required) {
  try { await access(path.join(root, file)); } catch { errors.push(`Missing Vite build output: ${file}`); }
}
for (const file of ["app 2.js", "src/auth-entry.js", "src/invite-entry.js", "src/workspace-entry.js", "lib/workspace-access.js", "api/workspaces/index.js", "api/workspaces/invitations/index.js", "api/workspaces/invitations/accept.js", "api/workspaces/members/index.js", "api/channels/catalog.js", "api/channels/connections.js"]) {
  const result = spawnSync(process.execPath, ["--check", file], { cwd: root, encoding: "utf8" });
  if (result.status !== 0) errors.push(`JavaScript syntax check failed for ${file}: ${result.stderr || result.stdout}`);
}
const html = await readFile(path.join(root, "public/auth.html"), "utf8").catch(() => "");
if (!html.includes("/assets/auth-")) errors.push("Auth page is missing its bundled module entry.");
const invite = await readFile(path.join(root, "public/invite.html"), "utf8").catch(() => "");
if (!invite.includes("/assets/invite-")) errors.push("Workspace invitation page is missing its bundled module entry.");
const workspaces = await readFile(path.join(root, "public/workspaces.html"), "utf8").catch(() => "");
if (!workspaces.includes("/assets/workspaces-")) errors.push("Workspace management page is missing its bundled module entry.");
const index = await readFile(path.join(root, "public/index.html"), "utf8").catch(() => "");
if (!index.includes("/assets/index-")) errors.push("Workspace page is missing its bundled application entry.");
if (errors.length) { for (const error of errors) console.error(`✗ ${error}`); process.exit(1); }
console.log("NUDGE Vite build output and JavaScript syntax checks passed.");
