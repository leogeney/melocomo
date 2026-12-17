/**
 * Formato corto del catálogo publicado: cada producto es una lista y lo que se repite (marca, categoría, tiendas)
 * va como número. Baja a menos de la mitad lo que el celular tiene que leer.
 */
import type { SealKey } from "./analyze";
import type { CatalogItem, SealSource } from "./catalog";

const SEALS: SealKey[] = ["azucares", "sodio", "saturadas", "trans", "edulcorantes"];
const SOURCES: SealSource[] = [null, "empaque", "analisis", "estimado", "natural"];

type Extra = Pick<CatalogItem, "ing" | "duda" | "off" | "t" | "ns" | "nova">;
type Row = [id: string, n: string, b: number, q: string, c: number, st: number, s: number, src: number, f?: string | 0, extra?: Extra];
export interface Compact {
  v: 1;
  b: string[];
  c: string[];
  st: string[][];
  p: Row[];
}

const indexer = <T>(key: (x: T) => string = String) => {
  const list: T[] = [];
  const pos = new Map<string, number>();
  return {
    list,
    of(x: T) {
      const k = key(x);
      let i = pos.get(k);
      if (i === undefined) {
        i = list.push(x) - 1;
        pos.set(k, i);
      }
      return i;
    },
  };
};

export function pack(items: CatalogItem[]): Compact {
  const b = indexer<string>();
  const c = indexer<string>();
  const st = indexer<string[]>((x) => x.join("|"));
  const p = items.map((it): Row => {
    const { id, n, q, f, s, src, b: brand, c: cat, st: stores, ...extra } = it;
    const row: Row = [id, n, b.of(brand), q, c.of(cat), st.of(stores), s.reduce((m, k) => m | (1 << SEALS.indexOf(k)), 0), SOURCES.indexOf(src)];
    const more = Object.keys(extra).length > 0;
    if (f || more) row.push(f ?? 0);
    if (more) row.push(extra);
    return row;
  });
  return { v: 1, b: b.list, c: c.list, st: st.list, p };
}

export function unpack(d: Compact): CatalogItem[] {
  return d.p.map(([id, n, b, q, c, st, s, src, f, extra]) => ({
    id,
    n,
    b: d.b[b],
    q,
    c: d.c[c],
    st: d.st[st],
    s: SEALS.filter((_, i) => s & (1 << i)),
    src: SOURCES[src],
    ...(f ? { f } : {}),
    ...extra,
  }));
}
