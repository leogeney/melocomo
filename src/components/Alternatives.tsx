import { useMemo } from "react";
import { alternatives } from "../lib/alternatives";
import type { Verdict } from "../lib/analyze";
import { verdictFromSeals, type CatalogItem } from "../lib/catalog";
import { Pack } from "./Pack";
import { VerdictBadge } from "./VerdictBadge";

interface Props {
  item: Pick<CatalogItem, "id" | "n" | "c" | "st">;
  verdict: Verdict;
  items: CatalogItem[] | null;
  onOpen: (it: CatalogItem) => void;
}

/** Productos parecidos del catálogo con mejor veredicto. No se muestra si no hay. */
export function Alternatives({ item, verdict, items, onOpen }: Props) {
  const list = useMemo(() => (items ? alternatives(item, verdict, items) : []), [item, verdict, items]);
  if (!list.length) return null;
  return (
    <section className="alts">
      <h3>Mejor llévate uno de estos</h3>
      <ul className="alt-list">
        {list.map((it) => (
          <li key={it.id}>
            <button className="alt" onClick={() => onOpen(it)}>
              <span className="thumb">
                <Pack name={it.n} category={it.c} size={44} />
              </span>
              <span className="alt-name">
                <strong>{it.n}</strong>
                <span className="card-meta">
                  {[it.b, it.q, it.st.join(", ")].filter(Boolean).join(" · ")}
                  {it.src === "estimado" && " · sellos estimados"}
                </span>
              </span>
              <VerdictBadge verdict={verdictFromSeals(it.s, it.src)} />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
