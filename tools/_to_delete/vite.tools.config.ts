// SOLO para armar el catálogo (temporal). No se usa en la app.
// Uso: npx vite --config vite.tools.config.ts --port 5180
import { defineConfig, type Plugin } from "vite";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, normalize } from "node:path";

function devSave(): Plugin {
  return {
    name: "dev-save",
    configureServer(server) {
      server.middlewares.use("/__save", (req, res) => {
        res.setHeader("Access-Control-Allow-Origin", "*");
        res.setHeader("Access-Control-Allow-Private-Network", "true");
        res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
        if (req.method === "OPTIONS") return res.end();
        const rel = normalize(new URL(req.url ?? "", "http://x").searchParams.get("path") ?? "x").replace(/^([.][.][\\/])+/, "");
        const file = join(process.cwd(), "tools", "data", rel);
        const chunks: Buffer[] = [];
        req.on("data", (c) => chunks.push(c));
        req.on("end", () => {
          mkdirSync(dirname(file), { recursive: true });
          writeFileSync(file, Buffer.concat(chunks));
          res.end("ok");
        });
      });
    },
  };
}
export default defineConfig({ plugins: [devSave()] });
