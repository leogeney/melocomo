/**
 * Enlaza en public/catalogo.json la foto de catálogo (fondo blanco) de cada producto, por código de barras.
 * Solo consulta tiendas cuyo robots.txt lo permite. No copia las fotos: guarda el número de la imagen.
 * Uso: npx tsx tools/fotosTiendas.ts            → consulta las tiendas (unos 30 minutos, sin afán)
 *      npx tsx tools/fotosTiendas.ts fotos.txt  → usa un archivo con líneas "código|o685195"
 * También escribe src/data/portada.json, lo que la portada muestra antes de cargar el catálogo.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { isInternalCode, norm, type CatalogItem } from "../src/lib/catalog";
import { FEATURED } from "../src/lib/featured";

const file = "public/catalogo.json";
const data = JSON.parse(readFileSync(file, "utf8")) as { productos: CatalogItem[]; resumen: { porCategoria: Record<string, number> } };
const photos = new Map<string, string>();

/** En orden de preferencia: [letra, dirección, códigos por consulta, parámetros extra, productos por consultar] */
const all = data.productos.filter((p) => !isInternalCode(p.id) && p.id.length > 7);
const STORES: [string, string, number, string, CatalogItem[]][] = [
  ["o", "www.olimpica.com", 10, "", all.filter((p) => p.st.includes("Olímpica"))], // su robots.txt no permite "&"
  ["d", "www.d1.com.co", 50, "_from=0&_to=49&", data.productos.filter((p) => p.st.includes("D1"))],
  ["j", "www.jumbocolombia.com", 50, "_from=0&_to=49&", all],
  ["c", "www.mercaldas.com", 50, "_from=0&_to=49&", all],
  ["g", "www.megatiendas.co", 50, "_from=0&_to=49&", all],
];

if (process.argv[2]) {
  for (const line of readFileSync(process.argv[2], "utf8").trim().split("\n")) {
    const [id, f] = line.split("|");
    photos.set(id, f);
  }
} else {
  for (const [letter, host, size, extra, items] of STORES) {
    const ids = items.map((p) => p.id).filter((id) => !photos.has(id));
    for (let i = 0; i < ids.length; i += size) {
      const fq = ids.slice(i, i + size).map((id) => `alternateIds_Ean:${id}`).join(",");
      const r = await fetch(`https://${host}/api/catalog_system/pub/products/search?${extra}fq=${fq}`).catch(() => null);
      const list = r?.ok ? ((await r.json()) as { items: { ean: string; images: { imageUrl: string }[] }[] }[]) : [];
      for (const sku of list.flatMap((p) => p.items)) {
        const n = sku.images[0]?.imageUrl.match(/ids\/(\d+)/)?.[1];
        if (n && !photos.has(sku.ean)) photos.set(sku.ean, letter + n);
      }
      await new Promise((ok) => setTimeout(ok, 300));
    }
    console.log(host, photos.size);
  }
}

/** Misma marca y mismas palabras, sin contar tamaño ni envase: es el mismo producto en otra presentación */
const SIZE = /^(\d.*|und|unds|un|ud|uds|unidad|unidades|pet|botella|lata|tetra|vidrio|bolsa|caja|paquete|pack|x|g|gr|grs|kg|ml|l|lt|lts|litro|litros|personal|familiar|mega|mini|de|el|la|los|las|y|con|en|sabor|a|c|s|plastica|retornable|desechable|doypack|tripack|sixpack|sobre|frasco|vaso|bot)$/;
const same = (it: CatalogItem) => {
  const w = [...new Set(norm(`${it.b} ${it.n}`).split(/[^a-z0-9]+/).filter((x) => x && !SIZE.test(x)))].sort();
  return w.length >= 3 ? `${it.c}|${w.join(" ")}` : null;
};

let own = 0, other = 0;
const byName = new Map<string, string>();
for (const it of data.productos) {
  delete it.f;
  const f = photos.get(it.id);
  if (!f) continue;
  it.f = f;
  own++;
  const k = same(it);
  if (k && !byName.has(k)) byName.set(k, `~${f}`);
}
for (const it of data.productos) {
  const k = it.f ? null : same(it);
  const f = k && byName.get(k);
  if (f) { it.f = f; other++; }
}
const counts: Record<string, number> = {};
for (const it of data.productos) counts[it.c] = (counts[it.c] ?? 0) + 1;
data.resumen.porCategoria = counts;
writeFileSync(file, JSON.stringify(data));

const byId = new Map(data.productos.map((p) => [p.id, p]));
const missing = FEATURED.filter((id) => !byId.get(id)?.f);
mkdirSync("src/data", { recursive: true });
writeFileSync(
  "src/data/portada.json",
  JSON.stringify({ total: data.productos.length, porCategoria: counts, productos: FEATURED.map((id) => byId.get(id)).filter((p) => p?.f) })
);
console.log({ conFoto: own, deOtraPresentacion: other, total: data.productos.length, portadaSinFoto: missing });
