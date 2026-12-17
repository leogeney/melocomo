import { useDeferredValue, useEffect, useMemo, useState } from "react";
import type { Verdict } from "../lib/analyze";
import { CATEGORIES, STORES, searchCatalog, sealText, suggestTerm, verdictFromSeals, type CatalogItem } from "../lib/catalog";
import { Photo } from "./Photo";
import { SealRow } from "./Seals";
import { VerdictBadge } from "./VerdictBadge";

type Sort = "relevancia" | "menos-azucar" | "mas-azucar" | "menos-sodio" | "mas-proteina";
const PAGE = 48;
/** Posición de la cifra en la tabla y sentido del orden */
const SORTS: Record<Exclude<Sort, "relevancia">, [number, 1 | -1]> = {
  "menos-azucar": [1, 1],
  "mas-azucar": [1, -1],
  "menos-sodio": [2, 1],
  "mas-proteina": [4, -1],
};
const VERDICTS: { v: "todos" | Verdict; label: string }[] = [
  { v: "todos", label: "Todos" },
  { v: "bien", label: "Buena opción" },
  { v: "moderacion", label: "De vez en cuando" },
  { v: "evitar", label: "Evitar" },
];

interface Props {
  items: CatalogItem[] | null;
  error: string | null;
  term: string;
  cat: string;
  onCat: (c: string) => void;
  onOpen: (it: CatalogItem) => void;
}

/** Catálogo completo de las tiendas con búsqueda local instantánea y filtros. */
export function CatalogBrowser({ items, error, term, cat, onCat, onOpen }: Props) {
  const [store, setStore] = useState<string>("Todas");
  const [verdict, setVerdict] = useState<"todos" | Verdict>("todos");
  const [sort, setSort] = useState<Sort>("relevancia");
  const [onlyPhoto, setOnlyPhoto] = useState(false);
  const [limit, setLimit] = useState(PAGE);
  const q = useDeferredValue(term);

  useEffect(() => setLimit(PAGE), [q, cat, store, verdict, sort, onlyPhoto]);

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
    if (onlyPhoto) list = list.filter((x) => x.f);
    if (sort !== "relevancia") {
      const [i, dir] = SORTS[sort];
      list = list.filter((x) => typeof x.t?.[i] === "number").sort((a, b) => (a.t![i]! - b.t![i]!) * dir);
    }
    return list;
  }, [found, cat, store, verdict, onlyPhoto, sort]);

  return (
    <section className="catalog block" id="catalogo" aria-labelledby="h-catalog">
      <div className="catalog-head">
        <h2 id="h-catalog">{q.trim() ? `Resultados para “${found.fixed ?? q.trim()}”` : cat === "Todas" ? "Todos los productos" : cat}</h2>
        <span className="muted">{items ? `${results.length.toLocaleString("es-CO")} productos` : "Cargando productos…"}</span>
      </div>

      <div className="chips" role="group" aria-label="Categoría">
        {["Todas", ...CATEGORIES].map((c) => (
          <button key={c} className={`chip${cat === c ? " on" : ""}`} aria-pressed={cat === c} onClick={() => onCat(c)}>
            {c}
          </button>
        ))}
      </div>
      <div className="filter-row">
        <div className="seg" role="group" aria-label="Veredicto">
          {VERDICTS.map(({ v, label }) => (
            <button key={v} className={`${verdict === v ? "on " : ""}sv-${v}`} aria-pressed={verdict === v} onClick={() => setVerdict(v)}>
              {label}
            </button>
          ))}
        </div>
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
          Ordenar
          <select id="f-sort" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
            <option value="relevancia">Más relevantes</option>
            <option value="menos-azucar">Menos azúcar</option>
            <option value="mas-azucar">Más azúcar</option>
            <option value="menos-sodio">Menos sodio</option>
            <option value="mas-proteina">Más proteína</option>
          </select>
        </label>
        <label className="check">
          <input type="checkbox" checked={onlyPhoto} onChange={(e) => setOnlyPhoto(e.target.checked)} />
          Solo con foto
        </label>
      </div>

      {error && <p className="error">{error}</p>}
      {found.fixed && found.list.length > 0 && (
        <p className="notice" role="status">
          No hay resultados para “{q.trim()}”. Te mostramos los de <strong>{found.fixed}</strong>.
        </p>
      )}
      {sort !== "relevancia" && <p className="muted small">Este orden solo incluye productos con tabla nutricional. Cifras por 100 g o ml.</p>}
      {items && results.length === 0 && (
        <div className="empty">
          <p className="muted">Ningún producto coincide{found.list.length > 0 ? " con estos filtros." : ". Prueba con otra palabra."}</p>
          {found.list.length > 0 && (
            <button
              className="pill"
              onClick={() => {
                onCat("Todas");
                setStore("Todas");
                setVerdict("todos");
                setSort("relevancia");
                setOnlyPhoto(false);
              }}
            >
              Quitar filtros
            </button>
          )}
        </div>
      )}

      <ul className="grid">
        {results.slice(0, limit).map((it) => {
          const metric = sort === "relevancia" ? null : it.t![SORTS[sort][0]]! * (sort === "menos-sodio" ? 1000 : 1);
          return (
            <li key={it.id}>
              <button className="card" onClick={() => onOpen(it)}>
                <span className="card-img">
                  <Photo item={it} size={300} />
                  <VerdictBadge verdict={verdictFromSeals(it.s, it.src)} />
                </span>
                <span className="card-body">
                  <strong>{it.n}</strong>
                  <span className="card-meta">{[it.b, it.q].filter(Boolean).join(", ")}</span>
                  {metric !== null && (
                    <b className="card-metric">
                      {metric.toLocaleString("es-CO", { maximumFractionDigits: 1 })} {sort === "menos-sodio" ? "mg de sodio" : sort === "mas-proteina" ? "g de proteína" : "g de azúcar"}
                    </b>
                  )}
                  <SealRow seals={it.s.map((k) => ({ key: k, text: sealText(k), estimated: it.src === "estimado" }))} size="sm" />
                  <span className="stores">
                    {it.st.join(", ")}
                    {it.src === "estimado" && ". Sellos estimados"}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {results.length > limit && (
        <button className="pill more" onClick={() => setLimit((l) => l + PAGE)}>
          Ver más productos
        </button>
      )}
    </section>
  );
}
