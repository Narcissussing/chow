import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import legacy from "@vitejs/plugin-legacy";

export default defineConfig(({ mode }) => {
  const { PORT = "3000" } = loadEnv(mode, "..", "");
  const express = `http://localhost:${PORT}`;

  return {
    plugins: [react(), legacy({ targets: ["iOS >= 12", "Safari >= 12", "defaults"], polyfills: true })],
    // CSS livré tel qu'écrit : le minifieur réécrit certaines valeurs (ex. background: none) sous une autre forme.
    build: { cssMinify: false },
    server: {
      proxy: {
        "/api": express,
        "/images": express,
      },
    },
  };
});
