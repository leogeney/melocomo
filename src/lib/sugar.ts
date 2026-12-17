import type { CatalogItem } from "./catalog";

/** Contenido del empaque en g o ml. null si son varias unidades o no se entiende */
export function packSize(q: string): number | null {
  const m = q.match(/^([\d.,]+) (g|ml|kg|L)$/);
  if (!m) return null;
  const n = Number(m[1].replace(/\./g, "").replace(",", "."));
  return n > 0 ? n * (m[2] === "kg" || m[2] === "L" ? 1000 : 1) : null;
}

/** Cucharaditas de azúcar (4 g) en todo el empaque, o null si faltan datos */
export function teaspoons(it: Pick<CatalogItem, "q" | "t">): number | null {
  const size = packSize(it.q);
  const sugar = it.t?.[1];
  return size === null || sugar === null || sugar === undefined ? null : Math.round((sugar * size) / 400);
}
