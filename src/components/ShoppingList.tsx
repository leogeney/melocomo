import { useState } from "react";
import { verdictFromSeals, type CatalogItem } from "../lib/catalog";
import { Photo } from "./Photo";
import { VerdictBadge } from "./VerdictBadge";

interface Props {
  items: CatalogItem[];
  onOpen: (it: CatalogItem) => void;
  onRemove: (code: string) => void;
  onClear: () => void;
}

const PARTS = [
  { v: "bien", one: "buena opción", many: "buenas opciones" },
  { v: "moderacion", one: "de vez en cuando", many: "de vez en cuando" },
  { v: "evitar", one: "para evitar", many: "para evitar" },
  { v: "sin-datos", one: "sin datos", many: "sin datos" },
] as const;

/** Lista de mercado con un resumen de qué tan sano va el carrito. */
export function ShoppingList({ items, onOpen, onRemove, onClear }: Props) {
  const [asking, setAsking] = useState(false);
  const count = (v: string) => items.filter((it) => verdictFromSeals(it.s, it.src) === v).length;
  const parts = PARTS.map((p) => ({ ...p, n: count(p.v) })).filter((p) => p.n > 0);

  if (!items.length)
    return (
      <section className="list block">
        <h1>Mi lista de mercado</h1>
        <p className="lead">Todavía está vacía. Busca un producto y toca "Agregar a mi lista": aquí verás qué tan sano va el carrito.</p>
      </section>
    );

  return (
    <section className="list block" aria-labelledby="list-title">
      <div className="list-head">
        <h1 id="list-title">Mi lista de mercado</h1>
        {asking ? (
          <span className="ask">
            ¿Vaciar la lista?
            <button onClick={onClear}>Sí, vaciar</button>
            <button onClick={() => setAsking(false)}>No</button>
          </span>
        ) : (
          <button className="link" onClick={() => setAsking(true)}>
            Vaciar
          </button>
        )}
      </div>
      <div className="bar" aria-hidden="true">
        {parts.map((p) => (
          <span key={p.v} className={`b-${p.v}`} style={{ flexGrow: p.n }} />
        ))}
      </div>
      <p className="lead">{parts.map((p) => `${p.n} ${p.n === 1 ? p.one : p.many}`).join(", ")}</p>
      <ul>
        {items.map((it) => (
          <li key={it.id}>
            <button className="hist" onClick={() => onOpen(it)}>
              <span className="thumb">
                <Photo item={it} />
              </span>
              <span className="h-name">{it.n}</span>
              <VerdictBadge verdict={verdictFromSeals(it.s, it.src)} />
            </button>
            <button className="del" aria-label={`Quitar ${it.n} de la lista`} onClick={() => onRemove(it.id)}>
              ×
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
