import type { Analysis } from "./analyze";
import { isDoubtful } from "./catalogBuild";

export const DOUBT =
  "Los datos que encontramos dicen que no lleva sellos, pero este tipo de producto casi siempre los tiene. Mira los octágonos del empaque.";

/** No deja pasar un "buena opción" cuando los datos no cuadran con el tipo de producto. */
export function guard(a: Analysis, name: string): Analysis {
  if (a.verdict !== "bien" || !isDoubtful(name, a.seals.map((s) => s.key))) return a;
  return { ...a, verdict: "sin-datos", headline: "Faltan datos para decidir", summary: DOUBT, findings: [] };
}
