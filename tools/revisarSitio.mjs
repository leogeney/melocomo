/**
 * Revisa dist/ después de compilar y detiene la publicación si algo está mal:
 * claves en el código, enlaces internos rotos, títulos, descripciones, textos alternativos, sitemap y HTTPS.
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const errors = [];
const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
const files = walk("dist");
const base = process.env.VITE_BASE ?? "/melocomo/";

// 1. Secretos: lo que llega al navegador lo puede leer cualquiera
const SECRETS = {
  "clave privada": /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  "token de GitHub": /\b(ghp|gho|ghs|github_pat)_[A-Za-z0-9_]{20,}/,
  "clave de AWS": /\bAKIA[0-9A-Z]{16}\b/,
  "clave de API": /\bsk-[A-Za-z0-9_-]{20,}/,
  "clave de Google": /\bAIza[0-9A-Za-z_-]{35}\b/,
  "contraseña de base de datos": /\b(postgres|mysql|mongodb)(ql|\+srv)?:\/\/[^\s"']+:[^\s"']+@/,
};
for (const f of files.filter((f) => /\.(js|html|css|json|txt|xml|webmanifest)$/.test(f))) {
  const text = readFileSync(f, "utf8");
  for (const [name, re] of Object.entries(SECRETS)) {
    const hit = text.match(re)?.[0];
    if (hit && hit !== process.env.VITE_FIREBASE_API_KEY) errors.push(`${f}: parece haber una ${name}`);
  }
  if (/(src|href)="http:\/\//.test(text)) errors.push(`${f}: enlace sin HTTPS`);
}

// 2. Páginas
const exists = (p) => existsSync(join("dist", p === "" ? "index.html" : p));
for (const f of files.filter((f) => f.endsWith(".html"))) {
  const html = readFileSync(f, "utf8");
  if (!/<title>[^<]{10,70}<\/title>/.test(html)) errors.push(`${f}: título ausente, muy corto o muy largo`);
  if (!/<meta name="description" content="[^"]{10,165}"/.test(html)) errors.push(`${f}: descripción ausente o muy larga`);
  if (!html.includes("Content-Security-Policy")) errors.push(`${f}: sin reglas de seguridad`);
  for (const [img] of html.matchAll(/<img\b[^>]*>/g)) if (!/\balt=/.test(img)) errors.push(`${f}: imagen sin texto alternativo`);
  for (const [, url] of html.matchAll(/\b(?:href|src)="([^"#]+)/g)) {
    if (/^(https:|mailto:|data:)/.test(url)) continue;
    if (!url.startsWith(base) || !exists(url.slice(base.length).split("?")[0])) errors.push(`${f}: enlace roto ${url}`);
  }
}

// 3. Archivos para buscadores y para compartir
for (const f of ["404.html", "robots.txt", "sitemap.xml", "favicon.ico", "vista-previa.jpg", "manifest.webmanifest"]) if (!exists(f)) errors.push(`falta ${f}`);
for (const [, url] of readFileSync("dist/sitemap.xml", "utf8").matchAll(/<loc>([^<]+)<\/loc>/g))
  if (!exists(new URL(url).pathname.replace("/melocomo/", ""))) errors.push(`sitemap.xml: ${url} no existe`);

if (errors.length) {
  console.error(`\nEl sitio tiene ${errors.length} problema(s):\n- ${errors.join("\n- ")}`);
  process.exit(1);
}
console.log(`Sitio revisado: ${files.length} archivos, sin claves expuestas ni enlaces rotos.`);
