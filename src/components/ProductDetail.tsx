import { useMemo, useState } from "react";
import { analyze, type Finding } from "../lib/analyze";
import { betterAlternatives, displayName, type Product } from "../lib/off";
import { Poster } from "./Poster";
import { VerdictBadge } from "./VerdictBadge";
import { AdviceCard } from "./AdviceCard";
import { Pack } from "./Pack";

interface Props {
  product: Product;
  onBack: () => void;
  onOpen: (p: Product) => void;
}

const ORDER: Record<Finding["level"], number> = { alto: 0, medio: 1, bajo: 2 };

export function ProductDetail({ product: p, onBack, onOpen }: Props) {
  const a = useMemo(() => analyze(p), [p]);
  const [alts, setAlts] = useState<Product[] | null>(null);
  const [altLoading, setAltLoading] = useState(false);
  const [altError, setAltError] = useState<string | null>(null);

  const bad = a.findings.filter((f) => !f.good && f.level !== "bajo").sort((x, y) => ORDER[x.level] - ORDER[y.level]);
  const good = a.findings.filter((f) => f.good || f.level === "bajo");
  const n = p.nutriments ?? {};
  const ingredients = p.ingredients_text_es || p.ingredients_text;

  async function loadAlts() {
    setAltLoading(true);
    setAltError(null);
    try {
      setAlts(await betterAlternatives(p));
    } catch (e) {
      setAltError((e as Error).message);
    } finally {
      setAltLoading(false);
    }
  }

  const row = (label: string, v: number | undefined, unit: string, mult = 1) =>
    v === undefined ? null : (
      <tr className={a.suspicious.includes(label.toLowerCase()) ? "bad-row" : undefined}>
        <th>{label}</th>
        <td>
          {(v * mult).toLocaleString("es-CO", { maximumFractionDigits: 1 })} {unit}
          {a.suspicious.includes(label.toLowerCase()) && " ⚠"}
        </td>
      </tr>
    );

  return (
    <article className="detail">
      <Poster
        name={displayName(p)}
        brand={p.brands?.split(",")[0]}
        category={(p.categories_tags ?? []).join(" ")}
        meta={p.quantity}
        verdict={a.verdict}
        headline={a.headline}
        summary={a.summary}
        seals={a.seals}
        onBack={onBack}
      >
        {a.exempt && <p className="poster-src">{a.exempt}</p>}
      </Poster>

      <div className="sheet">
      {a.verdict !== "sin-datos" && <AdviceCard product={p} analysis={a} />}

      {bad.length > 0 && (
        <section className="findings">
          <h3>Lo que debes saber</h3>
          <ul>
            {bad.map((f, i) => (
              <li key={i} className={`f f-${f.level}`}>
                <strong>{f.title}</strong>
                <p>{f.detail}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {good.length > 0 && (
        <section className="findings">
          <h3>A su favor</h3>
          <ul>
            {good.map((f, i) => (
              <li key={i} className="f f-good">
                <strong>{f.title}</strong>
                <p>{f.detail}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="two">
        <section>
          <h3>Tabla nutricional (por 100 {a.unit})</h3>
          <div className="table-wrap">
            <table>
              <tbody>
                {row("Energía", n["energy-kcal_100g"], "kcal")}
                {row("Azúcares", n.sugars_100g, "g")}
                {row("Sodio", n.sodium_100g, "mg", 1000)}
                {row("Grasa total", n.fat_100g, "g")}
                {row("Grasas saturadas", n["saturated-fat_100g"], "g")}
                {row("Grasas trans", n["trans-fat_100g"], "g")}
                {row("Proteína", n.proteins_100g, "g")}
                {row("Fibra", n.fiber_100g, "g")}
              </tbody>
            </table>
          </div>
          {a.missing.length > 0 && <p className="muted small">Sin dato: {a.missing.join(", ")}.</p>}
          {a.suspicious.length > 0 && (
            <p className="notice small">
              El valor de {a.suspicious.join(", ")} en Open Food Facts es imposible (error de carga), así que no se usó en el análisis.
              Revisa la tabla del empaque.
            </p>
          )}
        </section>
        {ingredients && (
          <section>
            <h3>Ingredientes</h3>
            <p className="ingredients">{ingredients}</p>
          </section>
        )}
      </div>

      <section className="alts">
        <h3>Alternativas más sanas</h3>
        {!alts && (
          <button onClick={loadAlts} disabled={altLoading}>
            {altLoading ? "Buscando…" : "Buscar productos parecidos con Nutri-Score A o B"}
          </button>
        )}
        {altError && <p className="error">{altError}</p>}
        {alts && alts.length === 0 && <p className="muted">No encontramos alternativas en esta categoría.</p>}
        {alts && alts.length > 0 && (
          <ul className="alt-list">
            {alts.map((x) => (
              <li key={x.code}>
                <button className="alt" onClick={() => onOpen(x)}>
                  <span className="thumb pack-bg"><Pack name={displayName(x)} size={44} /></span>
                  <span>{displayName(x)}</span>
                  <VerdictBadge verdict={analyze(x).verdict} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="disclaimer">
        Análisis automático con los límites de los sellos de advertencia (Res. 810 de 2021 y 2492 de 2022 de Minsalud) y las recomendaciones
        de la OMS para un adulto. Los datos vienen de{" "}
        <a href={`https://world.openfoodfacts.org/product/${p.code}`} target="_blank" rel="noreferrer">
          Open Food Facts
        </a>{" "}
        y pueden tener errores: compáralos con el empaque. Imagen ilustrativa. No reemplaza la orientación de un nutricionista o médico.
      </p>
      </div>
    </article>
  );
}
