/**
 * Agrega a public/catalogo.json la foto real y las cifras por 100 g/ml de cada producto, por código de barras.
 * Fuente: Open Food Facts (fotos con licencia CC BY-SA; se enlazan, no se copian).
 * Uso: npx tsx tools/agregarFotos.ts            → consulta Open Food Facts (unos 3 minutos)
 *      npx tsx tools/agregarFotos.ts datos.txt  → usa un archivo ya descargado
 */
import { readFileSync, writeFileSync } from "node:fs";
import { analyze } from "../src/lib/analyze";
import { isInternalCode, norm, type CatalogItem } from "../src/lib/catalog";
import { isDoubtful, isFresh, isNatural } from "../src/lib/catalogBuild";

const file = "public/catalogo.json";
const data = JSON.parse(readFileSync(file, "utf8")) as { productos: CatalogItem[]; resumen: { porFuente: Record<string, number> } };
type Row = { foto: string; t: (number | null)[]; ns: string; nova: number };
const rows = new Map<string, Row>();
const num = (s: unknown) => (s === "" || s === undefined || s === null || !Number.isFinite(Number(s)) ? null : Math.round(Number(s) * 100) / 100);

if (process.argv[2]) {
  for (const line of readFileSync(process.argv[2], "utf8").split("\n")) {
    const [id, foto, kcal, az, na, sat, prot, fib, ns, nova] = line.split("|");
    rows.set(id, { foto, t: [kcal, az, na, sat, prot, fib].map(num), ns, nova: Number(nova) || 0 });
  }
} else {
  const ids = data.productos.map((p) => p.id);
  for (let i = 0; i < ids.length; i += 100) {
    const q = `code:(${ids.slice(i, i + 100).join(" OR ")})`;
    const fields = "code,image_front_url,nutriments,nutriscore_grade,nova_group";
    const r = await fetch(`https://search.openfoodfacts.org/search?page_size=100&fields=${fields}&q=${encodeURIComponent(q)}`, {
      headers: { "User-Agent": "MeLoComo/1.0 (app estudiantil UFPSO)" },
    });
    if (!r.ok) throw new Error(`Open Food Facts respondió ${r.status}`);
    const { hits } = (await r.json()) as { hits: { code: string; image_front_url?: string; nutriments?: Record<string, number>; nutriscore_grade?: string; nova_group?: number }[] };
    for (const h of hits) {
      const g = (k: string) => num(h.nutriments?.[`${k}_100g`]);
      rows.set(h.code, {
        foto: h.image_front_url?.match(/(front_[a-z]{2}\.\d+)\.400\.jpg$/)?.[1] ?? "",
        t: ["energy-kcal", "sugars", "sodium", "saturated-fat", "proteins", "fiber"].map(g),
        ns: /^[a-e]$/.test(h.nutriscore_grade ?? "") ? h.nutriscore_grade! : "",
        nova: h.nova_group ?? 0,
      });
    }
    console.log(`${Math.min(i + 100, ids.length)}/${ids.length}`);
    await new Promise((ok) => setTimeout(ok, 300));
  }
}

/** Cifras posibles: si una no cuadra, no se muestra ninguna */
const sane = ([kcal, az, na, sat, prot, fib]: (number | null)[]) =>
  kcal !== null && az !== null && kcal >= 0 && kcal <= 900 && az <= 100 && (na ?? 0) <= 40 && (sat ?? 0) <= 100 && (prot ?? 0) <= 100 && (fib ?? 0) <= 100 &&
  az * 4 + (sat ?? 0) * 9 + (prot ?? 0) * 4 <= kcal * 1.25 + 15;

/** Misma marca y mismas palabras, sin contar tamaño ni envase: es el mismo producto en otra presentación */
const SIZE = /^(\d.*|und|unds|un|ud|uds|unidad|unidades|pet|botella|lata|tetra|vidrio|bolsa|caja|paquete|pack|x|g|gr|grs|kg|ml|l|lt|lts|litro|litros|personal|familiar|mega|mini|de|el|la|los|las|y|con|en|sabor|a|c|s|plastica|retornable|desechable|doypack|tripack|sixpack|sobre|frasco|vaso|bot)$/;
const same = (it: CatalogItem) => {
  const w = [...new Set(norm(`${it.b} ${it.n}`).split(/[^a-z0-9]+/).filter((x) => x && !SIZE.test(x)))].sort();
  return w.length >= 3 ? `${it.c}|${w.join(" ")}` : null;
};

/**
 * Con tabla completa, lo calculado reemplaza a lo estimado o a "sin datos". También corrige bebidas
 * endulzadas que pasaban por naturales (un té con azúcar no es solo té).
 */
const recalc = (it: CatalogItem, [kcal, az, na, sat, prot, fib]: (number | null)[]) => {
  const sweetDrink = it.src === "natural" && it.c === "Bebidas" && (az ?? 0) >= 2.5 && !/leche|coco|100 ?%|jugo|zumo|panela/i.test(it.n);
  if (it.src !== "estimado" && it.src !== null && !sweetDrink) return false;
  const u = (x: number | null) => x ?? undefined;
  const a = analyze({
    code: it.id, product_name_es: it.n, brands: it.b, quantity: it.q,
    nutriments: { "energy-kcal_100g": u(kcal), sugars_100g: u(az), sodium_100g: u(na), "saturated-fat_100g": u(sat), proteins_100g: u(prot), fiber_100g: u(fib) },
  });
  const seals = a.seals.map((x) => x.key);
  if ((a.missing.length && !sweetDrink) || a.suspicious.length || !kcal || isDoubtful(it.n, seals)) return false;
  it.s = seals;
  it.src = "analisis";
  return true;
};

const FRIED = /^(pasaboca|pboca|margarita|snack).*(pap|margarita)/i;

let own = 0, other = 0, table = 0, better = 0;
const byName = new Map<string, string>();
for (const it of data.productos) {
  delete it.f; delete it.t; delete it.ns; delete it.nova;
  if (it.src === "natural" && it.c === "Snacks y paquetes" && FRIED.test(it.n)) {
    it.src = "estimado"; // papas fritas de paquete: no son "solo papa"
    it.s = ["saturadas"];
  }
  if (isInternalCode(it.id)) {
    if (it.src === "analisis") {
      it.s = [];
      it.src = isNatural(it.n) || isFresh(it.n, it.c) ? "natural" : null;
    }
    continue;
  }
  if (it.c === "Lácteos y huevos" && /^avena.*hojuelas|^avena en hojuelas/i.test(it.n)) it.c = "Desayuno y cereales";
  const r = rows.get(it.id);
  if (!r) continue;
  if (r.foto) {
    it.f = r.foto.replace("front_", "");
    own++;
    const k = same(it);
    if (k && !byName.has(k)) byName.set(k, `${it.id}/${it.f}`);
  }
  // Sodio imposible para el tipo de producto (miligramos cargados como gramos): se descarta el dato y su sello
  const [, , na] = r.t;
  if (na !== null && na > (it.c === "Bebidas" ? 1 : it.c === "Salsas y condimentos" || it.c === "Despensa" ? 40 : 5)) {
    r.t[2] = null;
    if (it.src === "analisis") it.s = it.s.filter((k) => k !== "sodio");
  }
  // "Con sal" en el nombre y por encima del límite: lleva sello aunque la ficha no liste la sal
  if (it.src === "analisis" && (r.t[2] ?? 0) >= 0.3 && it.c !== "Bebidas" && /\bsal\b/i.test(it.n) && !/sin sal/i.test(it.n) && !it.s.includes("sodio")) it.s.push("sodio");
  if (!it.duda && sane(r.t)) {
    it.t = r.t;
    table++;
    if (recalc(it, r.t)) better++;
    if (r.ns) it.ns = r.ns;
    if (r.nova) it.nova = r.nova;
  }
}
for (const it of data.productos) {
  const k = it.f ? null : same(it);
  const f = k && byName.get(k);
  if (f) { it.f = f; other++; }
}
// Sellos vistos en la foto del empaque que la ficha no trae
const SEEN: Record<string, CatalogItem["s"]> = { "7702409009303": ["sodio"] };
for (const it of data.productos) if (SEEN[it.id]) { it.s = SEEN[it.id]; it.src = "empaque"; delete it.t; }
const count: Record<string, number> = {};
for (const it of data.productos) count[String(it.src)] = (count[String(it.src)] ?? 0) + 1;
data.resumen.porFuente = count;
writeFileSync(file, JSON.stringify(data));
console.log({ fotosPropias: own, fotosDeOtraPresentacion: other, conTabla: table, recalculados: better, porFuente: count, total: data.productos.length });
