import { useEffect, useState } from "react";
import type { Analysis } from "../lib/analyze";
import { getAdvice, ruleAdvice, type Advice } from "../lib/advice";
import type { Product } from "../lib/off";

interface Props {
  product: Product;
  analysis: Analysis;
}

/** Consejos para el producto. Muestra primero los de reglas y los cambia por los de IA cuando llegan. */
export function AdviceCard({ product, analysis }: Props) {
  const [advice, setAdvice] = useState<Advice>(() => ruleAdvice(product, analysis));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    setAdvice(ruleAdvice(product, analysis));
    setLoading(true);
    getAdvice(product, analysis)
      .then((a) => alive && setAdvice(a))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [product, analysis]);

  return (
    <section className="advice" aria-live="polite">
      <div className="advice-head">
        <h3>Consejos</h3>
        <span className={`advice-src${advice.source === "ia" ? " ia" : ""}`}>
          {loading ? "Pensando…" : advice.source === "ia" ? "Con IA · Gemini" : "Según el análisis"}
        </span>
      </div>
      {advice.source === "ia" && <p className="advice-sum">{advice.summary}</p>}
      <ul>
        {advice.tips.map((t, i) => (
          <li key={i}>{t}</li>
        ))}
      </ul>
      {advice.swap && (
        <p className="advice-swap">
          <strong>Mejor cámbialo por:</strong> {advice.swap}
        </p>
      )}
      <p className="advice-note">Orientación general para adultos sanos. No reemplaza a un nutricionista o médico.</p>
    </section>
  );
}
