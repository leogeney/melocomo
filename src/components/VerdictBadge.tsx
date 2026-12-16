import type { Verdict } from "../lib/analyze";

const VERDICT_LABEL: Record<Verdict, string> = {
  bien: "Buena opción",
  moderacion: "De vez en cuando",
  evitar: "Evitar",
  "sin-datos": "Sin datos",
};

export function VerdictBadge({ verdict }: { verdict: Verdict }) {
  return <span className={`badge v-${verdict}`}>{VERDICT_LABEL[verdict]}</span>;
}
