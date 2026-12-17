import { useMemo } from "react";
import { analyze, type Finding } from "../lib/analyze";
import type { CatalogItem } from "../lib/catalog";
import { guard } from "../lib/guard";
import { appCategory } from "../lib/catalogBuild";
import { displayName, type Product } from "../lib/off";
import { Nutrition } from "./Nutrition";
import { Photo } from "./Photo";
import { ReportButton } from "./ReportButton";
import { Poster } from "./Poster";
import { AdviceCard } from "./AdviceCard";
import { Alternatives } from "./Alternatives";

interface Props {
  product: Product;
  items: CatalogItem[] | null;
  onBack: () => void;
  onOpen: (it: CatalogItem) => void;
}

const ORDER: Record<Finding["level"], number> = { alto: 0, medio: 1, bajo: 2 };

export function ProductDetail({ product: p, items, onBack, onOpen }: Props) {
  const a = useMemo(() => guard(analyze(p), displayName(p)), [p]);
  const asItem = useMemo(() => ({ id: p.code, n: displayName(p), c: appCategory(displayName(p)), st: [] }), [p]);

  const bad = a.findings.filter((f) => !f.good && f.level !== "bajo").sort((x, y) => ORDER[x.level] - ORDER[y.level]);
  const good = a.findings.filter((f) => f.good || f.level === "bajo");
  const n = p.nutriments ?? {};
  const ingredients = p.ingredients_text_es || p.ingredients_text;

  return (
    <article className="detail">
      <Poster
        name={displayName(p)}
        brand={p.brands?.split(",")[0]}
        meta={p.quantity}
        verdict={a.verdict}
        headline={a.headline}
        summary={a.summary}
        seals={a.seals}
        photo={
          <Photo
            item={{ id: p.code, n: displayName(p), b: p.brands?.split(",")[0] ?? "" }}
            src={p.image_front_url ?? p.image_front_small_url ?? null}
            alt={displayName(p)}
            eager
          />
        }
        onBack={onBack}
      >
        {a.exempt && <p className="poster-src">{a.exempt}</p>}
      </Poster>

      <Alternatives item={asItem} verdict={a.verdict} items={items} onOpen={onOpen} />

      <div className="sheet">
        <div>
          <Nutrition n={n} unit={a.unit} nutriscore={p.nutriscore_grade} nova={p.nova_group} />
          {a.missing.length > 0 && <p className="muted small">Sin dato: {a.missing.join(", ")}.</p>}
          {a.suspicious.length > 0 && (
            <p className="notice small">
              El valor de {a.suspicious.join(", ")} en Open Food Facts es imposible (error de carga), así que no se usó en el análisis. Revisa la tabla
              del empaque.
            </p>
          )}
        </div>
        <div className="sheet-side">
          {a.verdict !== "sin-datos" && <AdviceCard product={p} analysis={a} />}
          {[
            { title: "Lo que debes saber", list: bad },
            { title: "A su favor", list: good },
          ].map(
            ({ title, list }) =>
              list.length > 0 && (
                <section className="findings" key={title}>
                  <h3>{title}</h3>
                  <ul>
                    {list.map((f, i) => (
                      <li key={i}>
                        <strong>{f.title}</strong>
                        <p>{f.detail}</p>
                      </li>
                    ))}
                  </ul>
                </section>
              )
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
        Análisis automático con los límites de los sellos de advertencia (Res. 810 de 2021 y 2492 de 2022 de Minsalud) y las recomendaciones de la OMS para
        un adulto. La foto y los datos vienen de{" "}
        <a href={`https://world.openfoodfacts.org/product/${p.code}`} target="_blank" rel="noreferrer">
          Open Food Facts
        </a>{" "}
        y pueden tener errores: compáralos con el empaque. No reemplaza la orientación de un nutricionista o médico.{" "}
        <ReportButton about={`${displayName(p)} (${p.code})`} />
      </p>
    </article>
  );
}
