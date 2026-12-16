import type { CSSProperties } from "react";
import type { Seal } from "../lib/analyze";

/** Octágono negro con reborde blanco, como en el empaque. */
export function SealOctagon({ seal, size = "md", i = 0 }: { seal: Seal; size?: "sm" | "md"; i?: number }) {
  const words = seal.text.split(" ");
  const top = words.slice(0, 2).join(" "); // EXCESO EN / CONTIENE
  const rest = words.slice(2).join(" ") || words.slice(1).join(" ");
  const isSweet = seal.key === "edulcorantes";
  return (
    <figure
      className={`octagon ${size}${isSweet ? " long" : ""}`}
      style={{ "--i": i } as CSSProperties}
      title={seal.estimated ? "Estimado con productos parecidos" : seal.text}
    >
      <div className="oct-shape">
        <span className="oct-top">{isSweet ? "CONTIENE" : top}</span>
        <span className="oct-main">{isSweet ? "EDULCORANTE" : rest}</span>
      </div>
      {seal.estimated && size === "md" && <figcaption>estimado</figcaption>}
    </figure>
  );
}

export function SealRow({ seals, size, stamp }: { seals: Seal[]; size?: "sm" | "md"; stamp?: boolean }) {
  if (!seals.length) return null;
  return (
    <div className={`seal-row ${size ?? "md"}${stamp ? " stamp" : ""}`}>
      {seals.map((s, i) => (
        <SealOctagon key={s.key} seal={s} size={size} i={i} />
      ))}
    </div>
  );
}
