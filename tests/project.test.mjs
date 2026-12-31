import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (file) => readFile(new URL(`../${file}`, import.meta.url), "utf8");

test("main workspace loads the existing stylesheet and application script", async () => {
  const html = await read("index.html");
  assert.match(html, /href="style 2\.css"/);
  assert.match(html, /src="app 2\.js"/);
});

test("authentication page loads the existing stylesheet and auth script", async () => {
  const html = await read("auth.html");
  assert.match(html, /href="style 2\.css"/);
  assert.match(html, /src="auth\.js"/);
});

test("prototype clearly labels local demo messaging", async () => {
  const html = await read("index.html");
  const app = await read("app 2.js");
  assert.match(html, /Demo · nothing is sent/);
  assert.match(app, /Send \(demo\)/);
});

test("no Supabase public browser credentials are required by the Neon app configuration", async () => {
  const env = await read(".env.example");
  assert.doesNotMatch(env, /^SUPABASE_(URL|PUBLISHABLE_KEY)=/m);
});
