import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { viteSingleFile } from "vite-plugin-singlefile";
import path from "node:path";

/* Two build modes:
   - default (`vite build`) — normal multi-file Vite output for the live dev/prod app.
   - `BUILD_SINGLE=1 vite build` — bundles everything (CSS + JS + assets) into a
     single dist/index.html that runs offline from file:// (used to generate the
     shareable demo HTML at scripts/inline-dist.mjs). */
const single = process.env.BUILD_SINGLE === "1";

export default defineConfig({
  plugins: [react(), ...(single ? [viteSingleFile()] : [])],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
  server: {
    port: 5173,
  },
});
