import type { ReactNode } from "react";
import type { Seal, Verdict } from "../lib/analyze";
import { Pack } from "./Pack";
import { SealRow } from "./Seals";
import { ShareButton } from "./ShareButton";

const WORD: Record<Verdict, string> = {
  evitar: "Mejor no",
  moderacion: "De vez en cuando",
  bien: "¡Dale!",
  "sin-datos": "Revisa el empaque",
};

interface Props {
  name: string;
  brand?: string;
  category?: string;
  meta?: string;
  verdict: Verdict;
  headline: string;
  summary: string;
  seals: Seal[];
  onBack: () => void;
  /** Está en la lista de mercado (undefined: no se puede guardar) */
  saved?: boolean;
  onSave?: () => void;
  children?: ReactNode;
}

/**
 * Cabecera de la ficha: el veredicto ocupa toda la pantalla con su color y los sellos
 * caen como estampados. Pensada para verse bien en un video vertical.
 */
export function Poster({ name, brand, category, meta, verdict, headline, summary, seals, onBack, saved, onSave, children }: Props) {
  return (
    <header className={`poster p-${verdict}`}>
      <button className="back" onClick={onBack}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        Volver
      </button>

      <div className="poster-pack">
        <Pack name={name} category={category} size={170} />
      </div>

      <div className="poster-id">
        {brand && !/^sin marca/i.test(brand) && <p className="poster-brand">{brand}</p>}
        <h1>{name}</h1>
        {meta && <p className="poster-meta">{meta}</p>}
      </div>

      <div className="poster-verdict">
        <h2 className="poster-word" aria-label={headline}>
          {WORD[verdict]}
        </h2>
      </div>

      <SealRow seals={seals} stamp />

      <p className="poster-sum">{summary}</p>
      <div className="poster-actions">
        {onSave && (
          <button className={`pill${saved ? " on" : ""}`} aria-pressed={saved} onClick={onSave}>
            {saved ? "En mi lista" : "Agregar a mi lista"}
          </button>
        )}
        <ShareButton name={name} word={WORD[verdict]} />
      </div>
      {children}
    </header>
  );
}
