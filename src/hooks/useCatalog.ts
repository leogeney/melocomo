import { useEffect, useState } from "react";
import type { CatalogItem } from "../lib/catalog";
import { unpack, type Compact } from "../lib/compact";

let cached: Promise<CatalogItem[]> | null = null;

/** Publicado usa productos.json (formato corto que arma el build); en desarrollo, el catálogo completo. */
async function load(): Promise<CatalogItem[]> {
  const r = await fetch(`${import.meta.env.BASE_URL}${import.meta.env.PROD ? "productos" : "catalogo"}.json`);
  if (!r.ok) throw new Error(`No se pudo cargar el catálogo (${r.status}). Recarga la página.`);
  const d = (await r.json()) as Compact | { productos: CatalogItem[] };
  return "productos" in d ? d.productos : unpack(d);
}

/** Catálogo de las tiendas, una sola vez por sesión. */
export function useCatalog() {
  const [items, setItems] = useState<CatalogItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    cached ??= load();
    cached.then(setItems).catch((e: Error) => {
      cached = null;
      setError(e.message);
    });
  }, []);

  return { items, error };
}
