import { useMemo } from "react";
import { CATEGORIES, verdictFromSeals, type CatalogItem } from "../lib/catalog";
import { teaspoons } from "../lib/sugar";
import { Photo } from "./Photo";
import { VerdictBadge } from "./VerdictBadge";

interface Props {
  items: CatalogItem[];
  byId: Map<string, CatalogItem>;
  onOpen: (it: CatalogItem) => void;
  onCategory: (c: string) => void;
}

/** Columnas del muro de la portada */
const WALL = [
  ["7702189057624", "7702084137520", "7702090031928", "7702914596794", "7702103080585", "7702129025157"],
  ["7702535001752", "7702025103829", "7702189053794", "7705326018694", "7702001054718", "7702993031292"],
  ["7702193100491", "7590011151110", "7702090029864", "7702189045720", "7702007065565", "7702047005330"],
];

const COVER: Record<(typeof CATEGORIES)[number], string> = {
  Bebidas: "7702535011799",
  "Lácteos y huevos": "7702001101474",
  "Snacks y paquetes": "7702189017604",
  "Galletas y ponqués": "7702914594462",
  "Dulces y chocolates": "7898024397861",
  Panadería: "7705326018694",
  "Desayuno y cereales": "7702024393887",
  Despensa: "7702084137520",
  "Salsas y condimentos": "7702097032751",
  "Carnes, embutidos y pescado": "7701101247266",
  "Frutas y verduras": "8000320010118",
  "Congelados y preparados": "7702402054409",
};

/** Cambios: [esto, por esto, posición de la cifra en la tabla, nombre de la cifra, unidad] */
const SWAPS: [string, string, number, string, "g" | "mg"][] = [
  ["7702535011089", "7702535010341", 1, "azúcar", "g"],
  ["7702103080585", "7702193100491", 1, "azúcar", "g"],
  ["7702189017604", "7704661930227", 2, "sodio", "mg"],
  ["7702001101474", "7701001915876", 1, "azúcar", "g"],
];

const DRINKS = ["7702535001752", "7709990350470", "7702535022511", "7702090029864", "7702609006508", "7702004013484"];

const fmt = (n: number) => n.toLocaleString("es-CO", { maximumFractionDigits: 1 });

export function Home({ items, byId, onOpen, onCategory }: Props) {
  const counts = useMemo(() => {
    const m: Record<string, number> = {};
    for (const it of items) m[it.c] = (m[it.c] ?? 0) + 1;
    return m;
  }, [items]);
  const get = (id: string) => byId.get(id);

  const swaps = SWAPS.map(([a, b, i, label, unit]) => ({ a: get(a), b: get(b), i, label, unit })).filter(
    (s): s is { a: CatalogItem; b: CatalogItem; i: number; label: string; unit: "g" | "mg" } =>
      Boolean(s.a?.t && s.b?.t) && verdictFromSeals(s.b!.s, s.b!.src) === "bien"
  );
  const drinks = DRINKS.map(get)
    .filter((x): x is CatalogItem => Boolean(x))
    .map((it) => ({ it, n: teaspoons(it) ?? 0 }))
    .filter((d) => d.n > 0)
    .sort((x, y) => y.n - x.n);
  const value = (it: CatalogItem, i: number, unit: "g" | "mg") => `${fmt((it.t?.[i] ?? 0) * (unit === "mg" ? 1000 : 1))} ${unit}`;

  return (
    <>
      <section className="block" aria-labelledby="h-cats">
        <h2 id="h-cats">¿Qué vas a comprar?</h2>
        <ul className="cats">
          {CATEGORIES.map((c) => {
            const it = get(COVER[c]);
            return (
              <li key={c}>
                <button onClick={() => onCategory(c)}>
                  <span className="cat-photo">{it && <Photo item={it} size={400} />}</span>
                  <strong>{c}</strong>
                  <span>{(counts[c] ?? 0).toLocaleString("es-CO")} productos</span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      {swaps.length > 0 && (
        <section className="block" aria-labelledby="h-swaps">
          <h2 id="h-swaps">Cambia esto por esto</h2>
          <p className="lead">Productos que se usan para lo mismo. Las cifras son por cada 100 g o ml.</p>
          <ul className="swaps">
            {swaps.map(({ a, b, i, label, unit }) => (
              <li key={a.id}>
                {[a, b].map((it) => (
                  <button key={it.id} onClick={() => onOpen(it)}>
                    <span className="swap-photo">
                      <Photo item={it} size={400} />
                      <VerdictBadge verdict={verdictFromSeals(it.s, it.src)} />
                    </span>
                    <strong>{it.n}</strong>
                    <span className="swap-n">
                      {value(it, i, unit)} <small>de {label}</small>
                    </span>
                  </button>
                ))}
                <svg className="swap-arrow" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </li>
            ))}
          </ul>
        </section>
      )}

      {drinks.length > 0 && (
        <section className="sugar" aria-labelledby="h-sugar">
          <div className="sugar-in">
            <h2 id="h-sugar">El azúcar que no se ve</h2>
            <p className="lead">Cada cubo es una cucharadita (4 g). Esto trae una botella personal completa.</p>
            <ul>
              {drinks.map(({ it, n }) => (
                <li key={it.id}>
                  <button onClick={() => onOpen(it)}>
                    <span className="cubes" aria-hidden="true">
                      {Array.from({ length: n }, (_, k) => (
                        <i key={k} />
                      ))}
                    </span>
                    <span className="sugar-photo">
                      <Photo item={it} size={400} />
                    </span>
                    <b>{n} cucharaditas</b>
                    <span>
                      {it.n}, {it.q}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <section className="block how" aria-labelledby="h-how">
        <h2 id="h-how">Cómo decide la app</h2>
        <ul>
          <li>
            <VerdictBadge verdict="bien" />
            <p>No lleva sellos de advertencia. Puede ir al carrito sin problema.</p>
          </li>
          <li>
            <VerdictBadge verdict="moderacion" />
            <p>Lleva un sello o contiene edulcorantes. Que no sea de todos los días.</p>
          </li>
          <li>
            <VerdictBadge verdict="evitar" />
            <p>Lleva dos sellos o más, o grasas trans. Casi siempre hay algo mejor al lado.</p>
          </li>
        </ul>
        <p className="lead">
          Los límites son los de los octágonos negros del Ministerio de Salud (resoluciones 810 de 2021 y 2492 de 2022). Cuando no hay tabla nutricional, el
          resultado se estima con productos parecidos y la app lo avisa.
        </p>
      </section>
    </>
  );
}

/** Muro de fotos de la portada: tres columnas que se mueven despacio. */
export function PhotoWall({ byId, onOpen }: { byId: Map<string, CatalogItem>; onOpen: (it: CatalogItem) => void }) {
  return (
    <div className="wall">
      {WALL.map((col, c) => {
        const list = col.map((id) => byId.get(id)).filter((x): x is CatalogItem => Boolean(x));
        return (
          <div className="wall-col" key={c}>
            {[0, 1].map((copy) => (
              <div className="wall-set" key={copy} aria-hidden={copy === 1}>
                {list.map((it) => (
                  <button key={it.id} tabIndex={copy ? -1 : 0} onClick={() => onOpen(it)} aria-label={it.n}>
                    <Photo item={it} size={400} eager />
                  </button>
                ))}
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
}
