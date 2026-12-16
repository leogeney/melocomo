import { useEffect, useMemo, useState } from "react";
import { analyze, type Verdict } from "../lib/analyze";
import { displayName, enrich, searchProducts, type Product } from "../lib/off";
import { SealRow } from "./Seals";
import { VerdictBadge } from "./VerdictBadge";
import { studioImage } from "../data/sugeridos";

type Filter = "todos" | Verdict | "sin-sellos";

const FILTERS: { key: Filter; label: string }[] = [
  { key: "todos", label: "Todos" },
  { key: "bien", label: "Buena opción" },
  { key: "sin-sellos", label: "Sin sellos" },
  { key: "moderacion", label: "De vez en cuando" },
  { key: "evitar", label: "Evitar" },
];

interface Props {
  term: string;
  onTerm: (t: string) => void;
  onOpen: (p: Product) => void;
}

export function Search({ term, onTerm, onOpen }: Props) {
  const [results, setResults] = useState<Product[]>([]);
  const [incomplete, setIncomplete] = useState<Product[]>([]);
  const [full, setFull] = useState<Record<string, Product>>({});
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("todos");
  const [showIncomplete, setShowIncomplete] = useState(false);

  useEffect(() => {
    const q = term.trim();
    setError(null);
    if (q.length < 3) {
      setResults([]);
      setIncomplete([]);
      setSearched("");
      return;
    }
    const ctrl = new AbortController();
    const t = window.setTimeout(async () => {
      setLoading(true);
      try {
        const r = await searchProducts(q, ctrl.signal);
        if (ctrl.signal.aborted) return;
        setResults(r.products);
        setIncomplete(r.incomplete);
        setSearched(q);
        setShowIncomplete(false);
        // Ficha completa (ingredientes, aditivos, NOVA) de los primeros resultados
        enrich(
          r.products.slice(0, 12),
          (p) => setFull((m) => ({ ...m, [p.code]: p })),
          ctrl.signal,
          (p) => setFull((m) => ({ ...m, [p.code]: p }))
        );
      } catch (e) {
        if ((e as Error).name !== "AbortError") setError((e as Error).message);
      } finally {
        if (!ctrl.signal.aborted) setLoading(false);
      }
    }, 450);
    return () => {
      window.clearTimeout(t);
      ctrl.abort();
    };
  }, [term]);

  const rows = useMemo(
    () =>
      results.map((base, i) => {
        const p = full[base.code] ?? base;
        // Los que pasan del puesto 12 se analizan con los datos del buscador
        return { p, a: analyze(p), ready: Boolean(full[base.code]) || i >= 12 };
      }),
    [results, full]
  );

  const visible = rows.filter(({ a }) =>
    filter === "todos" ? true : filter === "sin-sellos" ? a.seals.length === 0 && a.verdict !== "sin-datos" : a.verdict === filter
  );

  const q = term.trim();

  return (
    <section className="search" aria-label="Buscar productos">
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
          placeholder="Busca: Coca-Cola, Chocoramo, Alpinito, Margarita…"
          value={term}
          onChange={(e) => onTerm(e.target.value)}
        />
        {loading && <span className="spinner" aria-label="Buscando" />}
      </label>

      {q.length > 0 && q.length < 3 && <p className="muted">Escribe al menos 3 letras.</p>}
      {error && <p className="error">{error}</p>}

      {searched && (
        <>
          {results.length > 0 && (
            <div className="chips" role="group" aria-label="Filtrar resultados">
              {FILTERS.map((f) => (
                <button key={f.key} className={`chip${filter === f.key ? " on" : ""}`} onClick={() => setFilter(f.key)}>
                  {f.label}
                </button>
              ))}
            </div>
          )}

          {results.length === 0 && !loading && (
            <p className="muted">
              No encontramos "{searched}" con foto y datos confiables. Prueba con la marca (ej. "Postobón") o escanea el código de barras.
            </p>
          )}
          {results.length > 0 && visible.length === 0 && <p className="muted">Ningún resultado con ese filtro.</p>}

          <ul className="results">
            {visible.map(({ p, a, ready }) => (
              <li key={p.code}>
                <button className="result" onClick={() => onOpen(p)}>
                  <div className="thumb">
                    <img src={studioImage(p.code) ?? (p.image_front_small_url || p.image_front_url)} alt="" loading="lazy" />
                  </div>
                  <div className="r-body">
                    <strong>{displayName(p)}</strong>
                    <span className="muted">
                      {p.brands?.split(",")[0]}
                      {p.quantity ? ` · ${p.quantity}` : ""}
                    </span>
                    <SealRow seals={a.seals} size="sm" />
                  </div>
                  {ready ? <VerdictBadge verdict={a.verdict} /> : <span className="badge v-loading">Analizando</span>}
                </button>
              </li>
            ))}
          </ul>

          {incomplete.length > 0 && (
            <div className="incomplete">
              <button className="link" onClick={() => setShowIncomplete((v) => !v)}>
                {showIncomplete ? "Ocultar" : "Ver"} {incomplete.length} {incomplete.length === 1 ? "producto" : "productos"} sin tabla nutricional
              </button>
              {showIncomplete && (
                <ul className="results">
                  {incomplete.map((p) => (
                    <li key={p.code}>
                      <button className="result dim" onClick={() => onOpen(p)}>
                        <div className="thumb">
                          <img src={p.image_front_small_url || p.image_front_url} alt="" loading="lazy" />
                        </div>
                        <div className="r-body">
                          <strong>{displayName(p)}</strong>
                          <span className="muted">{p.brands?.split(",")[0]}</span>
                        </div>
                        <VerdictBadge verdict="sin-datos" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
}
