import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { copyFileSync } from "node:fs";
import tool from "./tool.json" with { type: "json" };

export default defineConfig({
  base: "./",
  esbuild: { charset: "ascii" },
  plugins: [
    react(),
    {
      name: "tool-metadata",
      transformIndexHtml: (html) =>
        html.replaceAll("%TOOL_SLUG%", tool.slug).replaceAll("%TOOL_NAME%", tool.name.fr),
    },
    {
      name: "bundle-notices",
      apply: "build",
      writeBundle() {
        copyFileSync("THIRD-PARTY-LICENSES.txt", "dist/THIRD-PARTY-LICENSES.txt");
      },
    },
  ],
  build: { target: "es2022", modulePreload: false },
});
