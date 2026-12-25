/*
 * Test server: runs the real app from src/ with fake Firebase (tests/e2e/mocks),
 * so the browser tests never touch real data. Start it with `npm run test:server`
 * (http://localhost:5199). Mock data resets on every page load.
 */
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");
const mock = (name) => path.join(here, "mocks", name);

export default defineConfig({
  root,
  cacheDir: path.join(here, ".vite"),
  plugins: [react(), tailwind()],
  server: { port: 5199, strictPort: true, fs: { allow: [root] } },
  resolve: {
    alias: [
      { find: "firebase/database", replacement: mock("mock-db.ts") },
      { find: "firebase/auth", replacement: mock("mock-auth.ts") },
      { find: "firebase/app", replacement: mock("mock-app.ts") },
      { find: "firebase/analytics", replacement: mock("mock-analytics.ts") },
      { find: /^@\//, replacement: path.join(root, "src") + "/" },
    ],
    dedupe: ["react", "react-dom"],
  },
});
