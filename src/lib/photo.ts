import type { CatalogItem } from "./catalog";

/** Tiendas de donde se enlaza la foto de catálogo (fondo blanco), por la letra con que empieza el campo `f` */
const HOSTS: Record<string, string> = {
  o: "olimpica",
  j: "jumbocolombiaio",
  d: "d1tiendas",
  c: "mercaldas",
  g: "megatiendas",
};

/** Foto de catálogo del producto, o null si ninguna tienda la tiene */
export function photoUrl(it: Pick<CatalogItem, "f">, size: 300 | 600 = 300): string | null {
  const m = it.f?.match(/^~?([a-z])(\d+)$/);
  const host = m && HOSTS[m[1]];
  return host ? `https://${host}.vteximg.com.br/arquivos/ids/${m[2]}-${size}-${size}/foto.jpg` : null;
}

/** La foto es del mismo producto pero en otro tamaño */
export const isOtherSize = (it: Pick<CatalogItem, "f">) => Boolean(it.f?.startsWith("~"));
