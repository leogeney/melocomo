import type { CatalogItem } from "./catalog";

/** Fotos guardadas en el sitio (portada): cargan al instante y también sin internet */
const LOCAL = new Map(
  Object.entries(import.meta.glob<string>("../assets/fotos/*.webp", { query: "?url", import: "default", eager: true })).map(([p, url]) => [
    p.replace(/^.*\/(\d+)\.webp$/, "$1"),
    url,
  ])
);

/** Las fotos de Open Food Facts viven en carpetas armadas con el código de barras */
const folder = (code: string) => (code.length <= 8 ? code : code.replace(/^(...)(...)(...)(.*)$/, "$1/$2/$3/$4"));

/** Foto real del producto, o null si nadie la ha subido */
export function photoUrl(it: Pick<CatalogItem, "id" | "f">, size: 200 | 400 = 200): string | null {
  const local = LOCAL.get(it.id);
  if (local) return local;
  if (!it.f) return null;
  const [code, rev] = it.f.includes("/") ? it.f.split("/") : [it.id, it.f];
  return `https://images.openfoodfacts.org/images/products/${folder(code)}/front_${rev}.${size}.jpg`;
}

/** La foto es del mismo producto pero en otro tamaño */
export const isOtherSize = (it: Pick<CatalogItem, "f">) => Boolean(it.f?.includes("/"));
