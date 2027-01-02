import { defineConfig } from "vite";
import { resolve } from "node:path";
export default defineConfig({
  publicDir: false,
  build: { outDir: "public", emptyOutDir: true, rollupOptions: { input: { index: resolve(process.cwd(), "index.html"), auth: resolve(process.cwd(), "auth.html"), invite: resolve(process.cwd(), "invite.html"), workspaces: resolve(process.cwd(), "workspaces.html") } } },
});
