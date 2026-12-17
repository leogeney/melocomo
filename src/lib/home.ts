import data from "../data/portada.json";
import type { CatalogItem } from "./catalog";

/** Datos de la portada, incluidos en la app (los escribe tools/fotosTiendas.ts) */
const d = data as unknown as { total: number; porCategoria: Record<string, number>; productos: CatalogItem[] };
export const HOME = { total: d.total, counts: d.porCategoria, byId: new Map(d.productos.map((p) => [p.id, p])) };
