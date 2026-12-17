import { createHash } from "node:crypto";
import { defineConfig, type Plugin } from "vite";
import type { CatalogItem } from "./src/lib/catalog";
import { pack } from "./src/lib/compact";
import react from "@vitejs/plugin-react";
import { existsSync, mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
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

/** Reglas de seguridad del navegador: solo HTTPS y solo código de este sitio (en desarrollo estorban) */
const security = (): Plugin => ({
  name: "security",
  apply: "build",
  transformIndexHtml: () => [
    {
      tag: "meta",
      injectTo: "head-prepend",
      attrs: {
        "http-equiv": "Content-Security-Policy",
        content: [
          "default-src 'self'",
          `script-src 'self'${process.env.VITE_FIREBASE_API_KEY ? " https://apis.google.com https://www.google.com https://www.gstatic.com" : ""}`,
          "style-src 'self' 'unsafe-inline'",
          "img-src 'self' data: https:",
          "font-src 'self' data:",
          "connect-src 'self' https:",
          "media-src 'self' blob:",
          `frame-src ${process.env.VITE_FIREBASE_API_KEY ? "https:" : "'none'"}`,
          "object-src 'none'",
          "base-uri 'self'",
          "form-action 'self'",
          "upgrade-insecure-requests",
        ].join("; "),
      },
    },
    { tag: "meta", injectTo: "head", attrs: { name: "referrer", content: "strict-origin-when-cross-origin" } },
  ],
});

/** Los enlaces de las páginas de texto apuntan a la carpeta donde vive el sitio */
const pageLinks = (): Plugin => {
  let base = "/";
  return {
    name: "page-links",
    configResolved: (c) => void (base = c.base),
    transformIndexHtml: { order: "post", handler: (html) => html.replace(/(<a\b[^>]*\bhref=")\/(?!\/)/g, (m, start: string, at: number) => (html.startsWith(base, at + start.length) && base !== "/" ? m : start + base)) },
  };
};

/** Publica el catálogo en formato corto (src/lib/compact.ts) en vez del completo */
const shortCatalog = (): Plugin => ({
  name: "short-catalog",
  apply: "build",
  closeBundle() {
    if (!existsSync("dist/catalogo.json")) return;
    const { productos } = JSON.parse(readFileSync("dist/catalogo.json", "utf8")) as { productos: CatalogItem[] };
    writeFileSync("dist/productos.json", JSON.stringify(pack(productos)));
    unlinkSync("dist/catalogo.json");
  },
});

/** Le dice a sw.js qué archivos guardar para que la app abra sin internet desde la primera visita */
const offlineFiles = () => ({
  name: "offline-files",
  apply: "build" as const,
  closeBundle() {
    if (!existsSync("dist/sw.js")) return;
    const files = readdirSync("dist/assets").filter((f) => !/^(nube|cloud)/.test(f)).map((f) => `./assets/${f}`);
    const version = createHash("sha1").update(files.join()).update(readFileSync("dist/productos.json")).digest("hex").slice(0, 8);
    const sw = readFileSync("dist/sw.js", "utf8")
      .replace('"melocomo-dev"', `"melocomo-${version}"`)
      .replace("const FILES = [];", `const FILES = ${JSON.stringify(files)};`);
    writeFileSync("dist/sw.js", sw);
  },
});

// En desarrollo: /offsearch y /off/ pasan por Vite hacia Open Food Facts (evita CORS).
// En producción lo mismo lo hace la Cloud Function de functions/.
export default defineConfig(({ command }) => ({
  // En GitHub Pages vive en /melocomo/. Para otro dominio: VITE_BASE=/ npm run build
  base: command === "build" ? (process.env.VITE_BASE ?? "/melocomo/") : "/",
  build: {
    rollupOptions: {
      input: ["index.html", "404.html"],
      output: { manualChunks: (id) => (/node_modules\/(@?firebase)\//.test(id) ? "nube" : undefined) },
    },
  },
  plugins: [react(), security(), pageLinks(), shortCatalog(), offlineFiles(), devSave()],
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
}));
