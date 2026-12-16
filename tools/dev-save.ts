import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, normalize } from "node:path";
import type { Plugin } from "vite";

/**
 * Herramienta temporal (solo `npm run dev` con TOOLS=1): POST /__save?path=x guarda el cuerpo en tools/data/.
 * La usan los scripts que arman el catálogo desde el navegador.
 */
export function devSave(): Plugin {
  return {
    name: "dev-save",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use("/__save", (req, res) => {
        if (req.method !== "POST") return res.end();
        const rel = normalize(new URL(req.url ?? "", "http://x").searchParams.get("path") ?? "x").replace(/^(\.\.[\\/])+/, "");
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
