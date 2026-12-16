import { useEffect, useMemo, useState } from "react";
import type { Analysis, Finding } from "../lib/analyze";
import { analyze } from "../lib/analyze";
import { DOUBT, guard } from "../lib/guard";
import { SEAL_EXPLAIN, SOURCE_LABEL, sealText, verdictFromSeals, type CatalogItem } from "../lib/catalog";
import { getProduct, hasNutrition, OFFLINE, type Product } from "../lib/off";
import { AdviceCard } from "./AdviceCard";
import { Alternatives } from "./Alternatives";
import { Poster } from "./Poster";

interface Props {
  item: CatalogItem;
  items: CatalogItem[] | null;
  saved: boolean;
  onSave: () => void;
  onBack: () => void;
  onOpen: (it: CatalogItem) => void;
}

const HEADLINE = { evitar: "Mejor evítalo", moderacion: "Cómelo de vez en cuando", bien: "Buena opción", "sin-datos": "Faltan datos para decidir" };

/** Ficha de un producto del catálogo: sellos de la tienda + tabla nutricional de Open Food Facts si existe. */
export function CatalogDetail({ item, items, saved, onSave, onBack, onOpen }: Props) {
  const [off, setOff] = useState<Product | null>(null);
  const [loadingOff, setLoadingOff] = useState(!OFFLINE);

  useEffect(() => {
    let alive = true;
    setOff(null);
    if (OFFLINE) return;
    setLoadingOff(true);
    getProduct(item.id)
      .then((p) => alive && setOff(p && hasNutrition(p) ? p : null))
      .catch(() => undefined)
      .finally(() => alive && setLoadingOff(false));
    return () => {
      alive = false;
    };
  }, [item.id]);

  // Los sellos del empaque (tienda) mandan; la tabla de Open Food Facts agrega cifras y explicación
  const full = useMemo(() => (off ? guard(analyze({ ...off, product_name_es: item.n, brands: item.b }), item.n) : null), [off, item]);
  const useFull = full && item.src !== "empaque";
  const seals = useFull ? full.seals.map((s) => s.key) : item.s;
  const src = useFull ? (full.verdict === "sin-datos" ? null : "analisis") : item.src;
  const v = useFull ? full.verdict : verdictFromSeals(item.s, item.src);

  const analysis: Analysis = useMemo(() => {
    if (useFull) return full!;
    const findings: Finding[] = item.s.map((k) => ({ key: k, level: k === "edulcorantes" ? "medio" : "alto", title: sealText(k), detail: SEAL_EXPLAIN[k] }));
    const names = item.s.map((k) => sealText(k).replace(/^EXCESO EN |^CONTIENE /, "").toLowerCase());
    const list = names.length > 1 ? `${names.slice(0, -1).join(", ")} y ${names[names.length - 1]}` : names[0];
    const summary =
      item.duda
        ? DOUBT
        : item.src === null
        ? "No encontramos los sellos ni la tabla nutricional de este producto. Revisa los octágonos en el empaque."
        : item.src === "natural"
          ? "Es un alimento natural o de un solo ingrediente: no lleva sellos de advertencia."
          : item.s.length
            ? `${item.src === "estimado" ? "Probablemente tiene" : "Tiene"} ${item.s.length === 1 ? "sello" : `${item.s.length} sellos`} de advertencia: ${list}.`
            : item.src === "estimado"
              ? "Por su tipo, no debería llevar sellos de advertencia."
              : "No lleva sellos de advertencia.";
    return {
      seals: item.s.map((k) => ({ key: k, text: sealText(k), estimated: item.src === "estimado" })),
      findings,
      verdict: v,
      headline: HEADLINE[v],
      summary,
      isLiquid: /ml|L\b/.test(item.q),
      unit: /ml|L\b/.test(item.q) ? "ml" : "g",
      missing: [],
      suspicious: [],
    };
  }, [useFull, full, item, v]);

  const product: Product = off ?? { code: item.id, product_name_es: item.n, brands: item.b, quantity: item.q, ingredients_text_es: item.ing };
  const n = off?.nutriments ?? {};
  const row = (label: string, val: number | undefined, unit: string, mult = 1) =>
    val === undefined ? null : (
      <tr>
        <th>{label}</th>
        <td>
          {(val * mult).toLocaleString("es-CO", { maximumFractionDigits: 1 })} {unit}
        </td>
      </tr>
    );

  return (
    <article className="detail">
      <Poster
        name={item.n}
        brand={item.b}
        category={item.c}
        meta={[item.q, item.st.length ? `En ${item.st.join(", ")}` : ""].filter(Boolean).join("  ·  ")}
        verdict={v}
        headline={analysis.headline}
        summary={analysis.summary}
        seals={seals.map((k) => ({ key: k, text: sealText(k), estimated: src === "estimado" }))}
        onBack={onBack}
        saved={saved}
        onSave={onSave}
      >
        {src && (
          <p className="poster-src">
            Fuente: {SOURCE_LABEL[src]}
            {src === "estimado" ? ". Acierta unas 7 de cada 10 veces; confírmalo con los octágonos del empaque." : "."}
          </p>
        )}
      </Poster>

      <div className="sheet">
      <Alternatives item={item} verdict={v} items={items} onOpen={onOpen} />
      {v !== "sin-datos" && <AdviceCard product={product} analysis={analysis} />}

      {analysis.findings.filter((f) => !f.good && f.level !== "bajo").length > 0 && (
        <section className="findings">
          <h3>Lo que debes saber</h3>
          <ul>
            {analysis.findings
              .filter((f) => !f.good && f.level !== "bajo")
              .map((f, i) => (
                <li key={i} className={`f f-${f.level}`}>
                  <strong>{f.title}</strong>
                  <p>{f.detail}</p>
                </li>
              ))}
          </ul>
        </section>
      )}

      <div className="two">
        <section>
          <h3>Tabla nutricional (por 100 {analysis.unit})</h3>
          {loadingOff ? (
            <p className="muted small">Buscando la tabla nutricional…</p>
          ) : off ? (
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
          ) : (
            <p className="muted small">
              {OFFLINE
                ? "Esta demo no se conecta a Open Food Facts. La app publicada sí muestra la tabla cuando existe."
                : "Este producto no tiene tabla nutricional en Open Food Facts. Revisa la del empaque."}
            </p>
          )}
        </section>
        {(item.ing || off?.ingredients_text_es || off?.ingredients_text) && (
          <section>
            <h3>Ingredientes</h3>
            <p className="ingredients">{item.ing || off?.ingredients_text_es || off?.ingredients_text}</p>
          </section>
        )}
      </div>

      <p className="disclaimer">
        Código de barras {item.id}. 
        Productos y sellos tomados de las tiendas en línea (D1 publica los sellos del empaque). Las cifras vienen de Open Food Facts cuando el
        producto está ahí. Los sellos "estimados" se infieren del tipo de producto y pueden no coincidir con el empaque. Imagen ilustrativa.
        No reemplaza la orientación de un nutricionista o médico.
      </p>
      </div>
    </article>
  );
}
