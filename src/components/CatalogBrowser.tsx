import { useDeferredValue, useEffect, useMemo, useState } from "react";
import type { Verdict } from "../lib/analyze";
import { CATEGORIES, STORES, searchCatalog, suggestTerm, verdictFromSeals, type CatalogItem } from "../lib/catalog";
import { Pack } from "./Pack";
import { SealRow } from "./Seals";
import { VerdictBadge } from "./VerdictBadge";
import { sealText } from "../lib/catalog";

type VFilter = "todos" | Verdict;
const PAGE = 60;

interface Props {
  items: CatalogItem[] | null;
  error: string | null;
  term: string;
  onTerm: (t: string) => void;
  onOpen: (it: CatalogItem) => void;
}

/** Catálogo completo de las tiendas con búsqueda local instantánea y filtros. */
export function CatalogBrowser({ items, error, term, onTerm, onOpen }: Props) {
  const [cat, setCat] = useState<string>("Todas");
  const [store, setStore] = useState<string>("Todas");
  const [verdict, setVerdict] = useState<VFilter>("todos");
  const [limit, setLimit] = useState(PAGE);
  const q = useDeferredValue(term);

  useEffect(() => setLimit(PAGE), [q, cat, store, verdict]);

  /** Resultados de la palabra escrita; si no hay, los de la palabra corregida */
  const found = useMemo(() => {
    if (!items) return { list: [] as CatalogItem[], fixed: null as string | null };
    const list = searchCatalog(items, q);
    if (list.length || !q.trim()) return { list, fixed: null };
    const fixed = suggestTerm(items, q);
    return { list: fixed ? searchCatalog(items, fixed) : list, fixed };
  }, [items, q]);

  const results = useMemo(() => {
    let list = found.list;
    if (cat !== "Todas") list = list.filter((x) => x.c === cat);
    if (store !== "Todas") list = list.filter((x) => x.st.includes(store));
    if (verdict !== "todos") list = list.filter((x) => verdictFromSeals(x.s, x.src) === verdict);
    return list;
  }, [found, cat, store, verdict]);

  const counts = useMemo(() => {
    const m: Record<string, number> = {};
    for (const it of items ?? []) m[it.c] = (m[it.c] ?? 0) + 1;
    return m;
  }, [items]);

  return (
    <section className="catalog" aria-label="Catálogo de productos">
      <label className="search-box">
        <span className="sr-only">Buscar producto</span>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2" />
          <path d="M20 20l-4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <input
          id="search"
          type="search"
          autoComplete="off"
          placeholder={items ? `Busca entre ${items.length.toLocaleString("es-CO")} productos: gaseosa, Margarita, arroz…` : "Cargando productos…"}
          value={term}
          onChange={(e) => onTerm(e.target.value)}
        />
      </label>

      <div className="filters">
        <div className="chips" role="group" aria-label="Categoría">
          {["Todas", ...CATEGORIES].map((c) => (
            <button key={c} className={`chip${cat === c ? " on" : ""}`} onClick={() => setCat(c)}>
              {c}
              {c !== "Todas" && counts[c] ? <span className="chip-n">{counts[c].toLocaleString("es-CO")}</span> : null}
            </button>
          ))}
        </div>
        <div className="filter-row">
          <label>
            Tienda
            <select id="f-store" value={store} onChange={(e) => setStore(e.target.value)}>
              <option>Todas</option>
              {STORES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label>
            Veredicto
            <select id="f-verdict" value={verdict} onChange={(e) => setVerdict(e.target.value as VFilter)}>
              <option value="todos">Todos</option>
              <option value="bien">Buena opción</option>
              <option value="moderacion">De vez en cuando</option>
              <option value="evitar">Evitar</option>
              <option value="sin-datos">Sin datos</option>
            </select>
          </label>
          <span className="muted small">{items ? `${results.length.toLocaleString("es-CO")} productos` : ""}</span>
        </div>
      </div>

      {error && <p className="error">{error}</p>}
      {found.fixed && found.list.length > 0 && (
        <p className="notice" role="status">
          No hay resultados para “{q.trim()}”. Te mostramos los de <strong>{found.fixed}</strong>.
        </p>
      )}
      {items && results.length === 0 && <p className="muted">Ningún producto coincide. Prueba con otra palabra o quita filtros.</p>}

      <ul className="grid">
        {results.slice(0, limit).map((it) => {
          const v = verdictFromSeals(it.s, it.src);
          return (
            <li key={it.id}>
              <button className={`card c-${v}`} onClick={() => onOpen(it)}>
                <div className="card-img">
                  <Pack name={it.n} category={it.c} size={112} />
                  <VerdictBadge verdict={v} />
                </div>
                <div className="card-body">
                  <strong>{it.n}</strong>
                  <span className="card-meta">
                    {it.b}
                    {it.q ? `, ${it.q}` : ""}
                  </span>
                  <SealRow seals={it.s.map((k) => ({ key: k, text: sealText(k), estimated: it.src === "estimado" }))} size="sm" />
                  <span className="stores">
                    {it.st.join(", ")}
                    {it.src === "estimado" && <em> · sellos estimados</em>}
                  </span>
                </div>
              </button>
            </li>
          );
        })}
      </ul>
      {results.length > limit && (
        <button className="more" onClick={() => setLimit((l) => l + PAGE)}>
          Ver más ({(results.length - limit).toLocaleString("es-CO")} restantes)
        </button>
      )}
    </section>
  );
}
