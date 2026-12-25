import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { basename, extname, resolve, sep } from "node:path";
import { createReadStream, existsSync, mkdirSync, readdirSync, copyFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const uiDirectory = fileURLToPath(new URL(".", import.meta.url));
const projectRoot = resolve(uiDirectory, "..");
const modelDirectory = resolve(projectRoot, "models");

function venueModelAssets(): Plugin {
  return {
    name: "standon-venue-model-assets",
    configureServer(server) {
      server.middlewares.use("/models", (req, res, next) => {
        const requested = decodeURIComponent((req.url || "").split("?")[0]);
        const filename = basename(requested);
        const file = resolve(modelDirectory, filename);
        if (!filename || !file.startsWith(modelDirectory + sep) || !existsSync(file)) return next();
        res.setHeader("Content-Type", extname(file).toLowerCase() === ".glb" ? "model/gltf-binary" : "application/octet-stream");
        createReadStream(file).pipe(res);
      });
    },
    closeBundle() {
      if (!existsSync(modelDirectory)) return;
      const output = resolve(uiDirectory, "dist", "models");
      mkdirSync(output, { recursive: true });
      for (const file of readdirSync(modelDirectory)) {
        const source = resolve(modelDirectory, file);
        if (existsSync(source) && extname(file).toLowerCase() === ".glb") copyFileSync(source, resolve(output, basename(file)));
      }
    }
  };
}

export default defineConfig({ plugins: [react(), venueModelAssets()], server: { port: 5173 }, base: "/" });
