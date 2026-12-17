import { useEffect, useMemo, useState } from "react";
import type { Analysis, Finding } from "../lib/analyze";
import { analyze } from "../lib/analyze";
import { DOUBT, guard } from "../lib/guard";
import { SEAL_EXPLAIN, SOURCE_LABEL, isInternalCode, sealText, verdictFromSeals, type CatalogItem } from "../lib/catalog";
import { getProduct, hasNutrition, OFFLINE, type Nutriments, type Product } from "../lib/off";
import { isOtherSize } from "../lib/photo";
import { teaspoons } from "../lib/sugar";
import { AdviceCard } from "./AdviceCard";
import { Alternatives } from "./Alternatives";
import { Nutrition } from "./Nutrition";
import { Photo } from "./Photo";
import { ReportButton } from "./ReportButton";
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
  const [loadingOff, setLoadingOff] = useState(false);

  useEffect(() => {
    let alive = true;
    setOff(null);
    setLoadingOff(false);
    if (OFFLINE || isInternalCode(item.id)) return;
    setLoadingOff(true);
    getProduct(item.id)
      .then((p) => alive && setOff(p && hasNutrition(p) ? p : null))
      .catch(() => undefined)
      .finally(() => alive && setLoadingOff(false));
    return () => {
      alive = false;
    };
  }, [item.id]);

  // El veredicto es el del catálogo, igual en la lista y en la ficha; Open Food Facts solo decide si el catálogo no tiene datos
  const full = useMemo(() => (off ? guard(analyze({ ...off, product_name_es: item.n, brands: item.b }), item.n) : null), [off, item]);
  const useFull = full && item.src === null && !item.duda;
  const seals = useFull ? full.seals.map((s) => s.key) : item.s;
  const src = useFull ? (full.verdict === "sin-datos" ? null : "analisis") : item.src;
  const v = useFull ? full.verdict : verdictFromSeals(item.s, item.src);

  const analysis: Analysis = useMemo(() => {
    if (useFull) return full!;
    const known = new Map((full?.findings ?? []).map((f) => [f.key, f]));
    const findings: Finding[] = item.s.map((k) => ({
      key: k,
      level: k === "edulcorantes" ? "medio" : "alto",
      title: known.get(k)?.title ?? sealText(k).charAt(0) + sealText(k).slice(1).toLowerCase(),
      detail: SEAL_EXPLAIN[k],
    }));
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
  // Primero la tabla completa en línea; si no, las cifras guardadas en el catálogo
  const n: Nutriments | null = item.duda ? null : (off?.nutriments ?? (item.t ? fromCatalog(item.t) : null));
  const ingredients = item.ing || off?.ingredients_text_es || off?.ingredients_text;
  const findings = analysis.findings.filter((f) => !f.good && f.level !== "bajo");

  return (
    <article className="detail">
      <Poster
        name={item.n}
        brand={item.b}
        meta={[item.q, item.st.length ? `en ${item.st.join(", ")}` : ""].filter(Boolean).join(", ")}
        verdict={v}
        headline={analysis.headline}
        summary={analysis.summary}
        seals={seals.map((k) => ({ key: k, text: sealText(k), estimated: src === "estimado" }))}
        photo={<Photo item={item} size={600} eager />}
        photoNote={item.f && isOtherSize(item) ? "Foto de otra presentación del mismo producto" : undefined}
        onBack={onBack}
        saved={saved}
        onSave={onSave}
      >
        {src && (
          <p className="poster-src">
            {SOURCE_LABEL[src]}
            {src === "estimado" ? ". Acierta unas 7 de cada 10 veces; confírmalo con los octágonos del empaque." : "."}
          </p>
        )}
      </Poster>

      <Alternatives item={item} verdict={v} items={items} onOpen={onOpen} />

      <div className="sheet">
        {n ? (
          <Nutrition n={n} unit={analysis.unit} spoons={item.duda ? null : teaspoons(item)} nutriscore={item.ns ?? off?.nutriscore_grade} nova={item.nova ?? off?.nova_group} />
        ) : (
          <section className="nutri">
            <h3>Tabla nutricional</h3>
            <p className="muted">{loadingOff ? "Buscando la tabla nutricional…" : "Nadie ha subido la tabla de este producto. Revisa la del empaque."}</p>
          </section>
        )}
        <div className="sheet-side">
          {v !== "sin-datos" && <AdviceCard product={product} analysis={analysis} />}
          {findings.length > 0 && (
            <section className="findings">
              <h3>Lo que debes saber</h3>
              <ul>
                {findings.map((f, i) => (
                  <li key={i}>
                    <strong>{f.title}</strong>
                    <p>{f.detail}</p>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {ingredients && (
            <section>
              <h3>Ingredientes</h3>
              <p className="ingredients">{ingredients}</p>
            </section>
          )}
        </div>
      </div>

      <p className="disclaimer">
        Código de barras {item.id}. Los productos vienen de las tiendas en línea y D1 publica los sellos del empaque. Las fotos de catálogo son de las tiendas y de sus marcas. Las cifras son de{" "}
        <a href={`https://world.openfoodfacts.org/product/${item.id}`} target="_blank" rel="noreferrer">
          Open Food Facts
        </a>{" "}
        y pueden tener errores: compáralas con el empaque. No reemplaza la orientación de un nutricionista o médico.{" "}
        <ReportButton about={`${item.n} (${item.id})`} />
      </p>
    </article>
  );
}

const fromCatalog = ([kcal, sugar, sodium, sat, protein, fiber]: (number | null)[]): Nutriments => ({
  "energy-kcal_100g": kcal ?? undefined,
  sugars_100g: sugar ?? undefined,
  sodium_100g: sodium ?? undefined,
  "saturated-fat_100g": sat ?? undefined,
  proteins_100g: protein ?? undefined,
  fiber_100g: fiber ?? undefined,
});
