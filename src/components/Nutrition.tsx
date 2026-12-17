import { DAILY } from "../lib/analyze";
import type { Nutriments } from "../lib/off";

interface Props {
  n: Nutriments;
  unit: "g" | "ml";
  /** Cucharaditas de azúcar en todo el empaque */
  spoons?: number | null;
  nutriscore?: string;
  nova?: number;
}

const ROWS: { key: keyof Nutriments; label: string; unit: string; mult?: number; max?: number }[] = [
  { key: "energy-kcal_100g", label: "Energía", unit: "kcal", max: 2000 },
  { key: "sugars_100g", label: "Azúcares", unit: "g", max: DAILY.sugar },
  { key: "sodium_100g", label: "Sodio", unit: "mg", mult: 1000, max: DAILY.sodiumMg },
  { key: "fat_100g", label: "Grasa total", unit: "g" },
  { key: "saturated-fat_100g", label: "Grasas saturadas", unit: "g", max: DAILY.satFat },
  { key: "trans-fat_100g", label: "Grasas trans", unit: "g" },
  { key: "proteins_100g", label: "Proteína", unit: "g" },
  { key: "fiber_100g", label: "Fibra", unit: "g" },
];
const NOVA = ["", "Natural o casi sin procesar", "Ingrediente de cocina", "Procesado", "Ultraprocesado"];
const fmt = (v: number) => v.toLocaleString("es-CO", { maximumFractionDigits: 1 });

/** Cifras por 100 g o ml, con una barra de cuánto representan del máximo diario. */
export function Nutrition({ n, unit, spoons, nutriscore, nova }: Props) {
  const ns = nutriscore && /^[a-e]$/.test(nutriscore) ? nutriscore : null;
  return (
    <section className="nutri">
      <h3>Qué trae por cada 100 {unit}</h3>
      <table>
        <tbody>
          {ROWS.map((r) => {
            const raw = n[r.key];
            if (raw === undefined || raw === null) return null;
            const v = Number(raw) * (r.mult ?? 1);
            const pct = r.max ? Math.min(100, (v / r.max) * 100) : null;
            return (
              <tr key={r.key}>
                <th scope="row">{r.label}</th>
                <td className="nutri-bar">
                  {pct !== null && (
                    <span title={`${fmt(pct)} % del máximo diario`}>
                      <i style={{ width: `${pct}%` }} />
                    </span>
                  )}
                </td>
                <td>
                  {fmt(v)} {r.unit}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="muted small">La barra muestra cuánto es del máximo diario para un adulto.</p>

      {Boolean(spoons) && (
        <div className="spoons">
          <span className="cubes" aria-hidden="true">
            {Array.from({ length: Math.min(spoons!, 60) }, (_, k) => (
              <i key={k} />
            ))}
          </span>
          <p>
            Todo el empaque trae <strong>{spoons} cucharaditas de azúcar</strong>.
          </p>
        </div>
      )}

      {(ns || Boolean(nova)) && (
        <dl className="scores">
          {ns && (
            <div>
              <dt>Nutri-Score</dt>
              <dd className="ns" aria-label={ns.toUpperCase()}>
                {["a", "b", "c", "d", "e"].map((l) => (
                  <span key={l} className={`ns-${l}${l === ns ? " on" : ""}`}>
                    {l.toUpperCase()}
                  </span>
                ))}
              </dd>
            </div>
          )}
          {Boolean(nova) && (
            <div>
              <dt>Procesamiento</dt>
              <dd>{NOVA[nova!]}</dd>
            </div>
          )}
        </dl>
      )}
    </section>
  );
}
