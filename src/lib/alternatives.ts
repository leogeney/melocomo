import type { Verdict } from "./analyze";
import { verdictFromSeals, type CatalogItem } from "./catalog";
import { typeKey } from "./catalogBuild";

/** Qué tan confiable es el dato. Lo estimado no está: nunca se recomienda */
const TRUST = { empaque: 3, analisis: 3, natural: 2 } as const;

/** "Sin azúcar" sin sello de edulcorante: el dato suele estar incompleto, así que no se recomienda */
const LIGHT = /\b(zero|cero|light|diet|sin az[uú]car(es)?)\b(?! a[nñ]adid)/i;

/** "galletas"/"galleta" y "yogurt"/"yogur" son el mismo tipo */
const kind = (k: string) => k.replace(/^yogurt$/, "yogur").replace(/(?<=[a-z]{3})s$/, "");

const keys = new WeakMap<CatalogItem, { k1: string; k2: string }>();
const keyOf = (it: CatalogItem) => {
  let k = keys.get(it);
  if (!k) keys.set(it, (k = typeKey(it.n)));
  return k;
};

/**
 * Productos del mismo tipo ("galletas" → "galletas") y categoría que sí son "buena opción".
 * Solo con datos reales; primero los que se venden en las mismas tiendas.
 */
export function alternatives(item: Pick<CatalogItem, "id" | "n" | "c" | "st">, verdict: Verdict, items: CatalogItem[], max = 4): CatalogItem[] {
  if (verdict !== "evitar" && verdict !== "moderacion") return [];
  const { k1, k2 } = typeKey(item.n);
  if (!k1) return [];
  const found: [number, CatalogItem][] = [];
  for (const it of items) {
    if (it.id === item.id || it.c !== item.c || it.src === null || it.src === "estimado") continue;
    if (verdictFromSeals(it.s, it.src) !== "bien" || LIGHT.test(it.n)) continue;
    const k = keyOf(it);
    if (kind(k.k1) !== kind(k1)) continue;
    const sameStore = it.st.some((s) => item.st.includes(s)) ? 1 : 0;
    found.push([TRUST[it.src] * 2 + (k.k2 === k2 ? 2 : 0) + sameStore + it.st.length * 0.3, it]);
  }
  // Para una bebida, el agua siempre es buen reemplazo: completa la lista después de las del mismo tipo
  if (item.c === "Bebidas" && found.length < max)
    for (const it of items)
      if (it.src === "natural" && it.c === "Bebidas" && it.id !== item.id && keyOf(it).k1 === "agua")
        found.push([it.st.filter((s) => item.st.includes(s)).length + it.st.length * 0.3 + (it.f ? 1 : 0) - 100, it]);
  found.sort((a, b) => b[0] - a[0]);
  // Máximo uno por marca, para que haya variedad
  const brands = new Set<string>();
  const out: CatalogItem[] = [];
  for (const [, it] of found) {
    const b = it.b.toLowerCase();
    if (brands.has(b)) continue;
    brands.add(b);
    out.push(it);
    if (out.length === max) break;
  }
  return out;
}
