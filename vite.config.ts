import { createHash } from "node:crypto";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

/**
 * Solo en desarrollo (npm run dev): POST /__save?path=archivo.json guarda el cuerpo en tools/data/.
 * Lo usa tools/buildCatalog.ts para regenerar el catálogo. No existe en el sitio publicado.
 */
function devSave(): Plugin {
  const base = resolve(process.cwd(), "tools", "data");
  return {
    name: "dev-save",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use("/__save", (req, res) => {
        const rel = new URL(req.url ?? "", "http://x").searchParams.get("path") ?? "";
        const file = resolve(join(base, rel));
        if (req.method !== "POST" || !/^[\w./-]+$/.test(rel) || !file.startsWith(base)) {
          res.statusCode = 400;
          return res.end("ruta no permitida");
        }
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

/** Le dice a sw.js qué archivos guardar para que la app abra sin internet desde la primera visita */
const offlineFiles = () => ({
  name: "offline-files",
  apply: "build" as const,
  closeBundle() {
    if (!existsSync("dist/sw.js")) return;
    const files = readdirSync("dist/assets").map((f) => `./assets/${f}`);
    const version = createHash("sha1").update(files.join()).update(readFileSync("dist/catalogo.json")).digest("hex").slice(0, 8);
    const sw = readFileSync("dist/sw.js", "utf8")
      .replace('"melocomo-dev"', `"melocomo-${version}"`)
      .replace("const FILES = [];", `const FILES = ${JSON.stringify(files)};`);
    writeFileSync("dist/sw.js", sw);
  },
});

// En desarrollo: /offsearch y /off/ pasan por Vite hacia Open Food Facts (evita CORS).
// En producción lo mismo lo hace la Cloud Function de functions/.
export default defineConfig({
  base: "./", // funciona en leogeney.github.io/melocomo y en Firebase
  plugins: [react(), offlineFiles(), devSave()],
  server: {
    proxy: {
      "/offsearch": {
        target: "https://search.openfoodfacts.org",
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/offsearch/, ""),
        headers: { "User-Agent": "MeLoComo/1.0 (app estudiantil UFPSO)" },
      },
      "/off/": {
        target: "https://world.openfoodfacts.org",
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/off/, ""),
        headers: { "User-Agent": "MeLoComo/1.0 (app estudiantil UFPSO)" },
      },
    },
  },
});
