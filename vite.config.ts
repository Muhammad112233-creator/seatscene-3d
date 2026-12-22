import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// base './' makes the build portable: it works on GitHub Pages project sites,
// user sites, and any static host without reconfiguration.
export default defineConfig({
  base: "./",
  plugins: [react()],
  build: {
    outDir: "dist",
    chunkSizeWarningLimit: 1800,
    sourcemap: false,
  },
  server: {
    host: true,
    port: 5173,
    allowedHosts: true,
  },
  preview: {
    host: true,
    port: 4173,
    allowedHosts: true,
  },
});
