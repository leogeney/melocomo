import type { Seal, SealKey } from "../lib/analyze";
import type { Product } from "../lib/off";
import { SUGERIDOS, type Suggested } from "../data/sugeridos";
import { SealRow } from "./Seals";
import { VerdictBadge } from "./VerdictBadge";

const SEAL_TEXT: Record<SealKey, string> = {
  azucares: "EXCESO EN AZÚCARES",
  sodio: "EXCESO EN SODIO",
  saturadas: "EXCESO EN GRASAS SATURADAS",
  trans: "EXCESO EN GRASAS TRANS",
  edulcorantes: "CONTIENE EDULCORANTE",
};
const toSeals = (keys: SealKey[]): Seal[] => keys.map((key) => ({ key, text: SEAL_TEXT[key], estimated: false }));

interface Props {
  onOpen: (p: Product) => void;
}

/** Portada: productos colombianos conocidos, por categoría, para explorar sin buscar. */
export function Suggestions({ onOpen }: Props) {
  // Nombre y marca revisados a mano; la ficha completa se pide al abrir el producto
  const open = (x: Suggested) =>
    onOpen({ code: x.code, product_name_es: x.name, product_name: x.name, brands: x.brand, quantity: x.quantity, image_front_small_url: x.image, image_front_url: x.image });

  return (
    <section className="suggest" aria-label="Productos sugeridos">
      <div className="suggest-head">
        <h2>Lo que más se compra</h2>
        <p className="muted">Los más vendidos del supermercado en Colombia, analizados. Toca uno para ver por qué y qué te conviene.</p>
      </div>
      {SUGERIDOS.map((g) => (
        <div key={g.title} className="shelf">
          <h3>{g.title}</h3>
          <ul className="shelf-row">
            {g.items.map((s) => {
              return (
                <li key={s.code}>
                  <button className="card" onClick={() => open(s)}>
                    <div className="card-img">
                      <img src={s.image} alt="" loading="lazy" />
                    </div>
                    <div className="card-body">
                      <strong>{s.name}</strong>
                      <span className="muted">
                        {s.brand}
                        {s.quantity ? ` · ${s.quantity}` : ""}
                      </span>
                      <SealRow seals={toSeals(s.seals)} size="sm" />
                      <div className="card-foot">
                        <VerdictBadge verdict={s.verdict} />
                        {s.rank !== null && s.rank <= 25 && <span className="rank">Top {s.rank}</span>}
                      </div>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </section>
  );
}
