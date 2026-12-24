import path from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  root: path.resolve(__dirname, "UI"),
  publicDir: path.resolve(__dirname, "Models"),
  plugins: [react()],
  assetsInclude: ["**/*.glb", "**/*.gltf"],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "UI/src"),
      "@api": path.resolve(__dirname, "API"),
    },
  },
  build: {
    outDir: path.resolve(__dirname, "UI/dist"),
    emptyOutDir: true,
  },
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: "http://localhost:3000",
        changeOrigin: true,
      },
    },
  },
});
