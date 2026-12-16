import { useEffect, useState } from "react";
import type { CatalogItem } from "../lib/catalog";

let cached: Promise<CatalogItem[]> | null = null;

/** Carga el catálogo de las tiendas (public/catalogo.json), una sola vez por sesión. */
export function useCatalog() {
  const [items, setItems] = useState<CatalogItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    cached ??= fetch(`${import.meta.env.BASE_URL}catalogo.json`).then((r) => {
      if (!r.ok) throw new Error(`No se pudo cargar el catálogo (${r.status})`);
      return r.json() as Promise<{ productos: CatalogItem[] }>;
    }).then((d) => d.productos);
    cached.then(setItems).catch((e: Error) => {
      cached = null;
      setError(e.message);
    });
  }, []);

  return { items, error };
}
