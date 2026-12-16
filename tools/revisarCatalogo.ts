/**
 * Revisa public/catalogo.json sin volver a descargar las tiendas: marca como dudosos los productos
 * cuyos datos no cuadran con su tipo y actualiza el resumen. Uso: npx tsx tools/revisarCatalogo.ts
 */
import { readFileSync, writeFileSync } from "node:fs";
import type { CatalogItem } from "../src/lib/catalog";
import { badSize, isDoubtful, isFresh, isNatural } from "../src/lib/catalogBuild";

const file = "public/catalogo.json";
const data = JSON.parse(readFileSync(file, "utf8")) as { productos: CatalogItem[]; resumen: { porFuente: Record<string, number> } };
let n = 0;
for (const it of data.productos) {
  if (badSize(it.q)) it.q = "";
  if (/sorpresa|huevos?.*(chocolate|pascua)/i.test(it.n) && it.c === "Lácteos y huevos") it.c = "Dulces y chocolates";
  // "Huevo sorpresa" es un dulce, no un huevo
  if (it.src === "natural" && !isNatural(it.n) && !isFresh(it.n, it.c)) {
    console.log("ya no es natural:", it.n);
    it.src = null;
  }
  if ((it.src === "analisis" || it.src === "estimado") && isDoubtful(it.n, it.s)) {
    it.src = null;
    it.duda = 1;
    n++;
  }
}
const count: Record<string, number> = {};
for (const it of data.productos) count[String(it.src)] = (count[String(it.src)] ?? 0) + 1;
data.resumen.porFuente = count;
writeFileSync(file, JSON.stringify(data));
console.log(`${n} productos marcados como dudosos`, count);
