import type { ReactNode } from "react";
import type { Seal, Verdict } from "../lib/analyze";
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
  meta?: string;
  verdict: Verdict;
  headline: string;
  summary: string;
  seals: Seal[];
  photo: ReactNode;
  /** Aclaración bajo la foto */
  photoNote?: string;
  onBack: () => void;
  /** Está en la lista de mercado (undefined: no se puede guardar) */
  saved?: boolean;
  onSave?: () => void;
  children?: ReactNode;
}

/** Cabecera de la ficha: la foto grande a un lado y el veredicto con sus sellos al otro. */
export function Poster({ name, brand, meta, verdict, headline, summary, seals, photo, photoNote, onBack, saved, onSave, children }: Props) {
  return (
    <header className={`poster p-${verdict}`}>
      <figure className="poster-photo">
        <button className="back" onClick={onBack}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Volver
        </button>
        {photo}
        {photoNote && <figcaption>{photoNote}</figcaption>}
      </figure>

      <div className="poster-info">
        <div>
          {brand && !/^sin marca/i.test(brand) && <p className="poster-brand">{brand}</p>}
          <h1>{name}</h1>
          {meta && <p className="poster-meta">{meta}</p>}
        </div>
        <h2 className="poster-word" aria-label={headline}>
          {WORD[verdict]}
        </h2>
        <p className="poster-sum">{summary}</p>
        <SealRow seals={seals} stamp />
        <div className="poster-actions">
          {onSave && (
            <button className={`pill${saved ? " on" : ""}`} aria-pressed={saved} onClick={onSave}>
              {saved ? "En mi lista" : "Agregar a mi lista"}
            </button>
          )}
          <ShareButton name={name} word={WORD[verdict]} />
        </div>
        {children}
      </div>
    </header>
  );
}
