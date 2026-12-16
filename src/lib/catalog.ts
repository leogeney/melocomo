/**
 * Catálogo de productos de supermercados colombianos (D1, Éxito, Olímpica) y su calificación.
 *
 * Fuente de los sellos, de mejor a peor:
 *  - "empaque":  sellos oficiales que publica la tienda (D1 los trae en cada producto).
 *  - "analisis": calculados con la tabla nutricional de Open Food Facts (mismo código de barras).
 *  - "estimado": probables según productos parecidos con tabla nutricional (o reglas del tipo de producto).
 *  - "natural":  alimento natural o de un solo ingrediente; no lleva sellos (Res. 810 de 2021).
 *  - null:       no hay cómo saberlo.
 */
import type { SealKey, Verdict } from "./analyze";

export type SealSource = "empaque" | "analisis" | "estimado" | "natural" | null;

export interface CatalogItem {
  /** Código de barras (EAN) */
  id: string;
  /** Nombre limpio */
  n: string;
  /** Marca */
  b: string;
  /** Presentación (ej. "400 ml") */
  q: string;
  /** Categoría de la app */
  c: string;
  /** Tiendas donde se vende */
  st: string[];
  /** Sellos de advertencia */
  s: SealKey[];
  src: SealSource;
  /** Ingredientes (cuando la tienda los publica) */
  ing?: string;
  /** Tiene ficha nutricional en Open Food Facts */
  off?: 1;
}

export const STORES = ["D1", "Éxito", "Olímpica"] as const;

export const CATEGORIES = [
  "Bebidas",
  "Lácteos y huevos",
  "Snacks y paquetes",
  "Galletas y ponqués",
  "Dulces y chocolates",
  "Panadería",
  "Desayuno y cereales",
  "Despensa",
  "Salsas y condimentos",
  "Carnes, embutidos y pescado",
  "Frutas y verduras",
  "Congelados y preparados",
] as const;

const SEAL_TEXT: Record<SealKey, string> = {
  azucares: "EXCESO EN AZÚCARES",
  sodio: "EXCESO EN SODIO",
  saturadas: "EXCESO EN GRASAS SATURADAS",
  trans: "EXCESO EN GRASAS TRANS",
  edulcorantes: "CONTIENE EDULCORANTE",
};
export const sealText = (k: SealKey) => SEAL_TEXT[k];

/** Veredicto a partir de los sellos (mismo criterio que el análisis completo). */
export function verdictFromSeals(seals: SealKey[], src: SealSource): Verdict {
  if (src === null) return "sin-datos";
  if (seals.includes("trans")) return "evitar";
  const n = seals.filter((s) => s !== "edulcorantes").length;
  if (n >= 2) return "evitar";
  if (n === 1 || seals.includes("edulcorantes")) return "moderacion";
  return "bien";
}

const norm = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9%]+/g, " ").trim();

/** Texto normalizado de cada producto, calculado una sola vez (el catálogo tiene decenas de miles) */
const index = new WeakMap<CatalogItem, { name: string; hay: string }>();
function indexed(it: CatalogItem) {
  let x = index.get(it);
  if (!x) {
    const name = norm(it.n);
    x = { name, hay: `${name} ${norm(it.b)} ${norm(it.c)}` };
    index.set(it, x);
  }
  return x;
}

/** Búsqueda local: todas las palabras deben aparecer en nombre, marca o categoría. */
export function searchCatalog(items: CatalogItem[], term: string): CatalogItem[] {
  const words = norm(term).split(" ").filter(Boolean);
  if (!words.length) {
    // Sin búsqueda: primero lo que se vende en más tiendas y tiene mejores datos
    return [...items].sort((a, b) => rank(b) - rank(a));
  }
  const scored: [number, CatalogItem][] = [];
  for (const it of items) {
    const { name, hay } = indexed(it);
    if (!words.every((w) => hay.includes(w))) continue;
    // Más arriba: coincide al inicio del nombre, más palabras en el nombre, más tiendas, mejor fuente de datos
    let score = words.filter((w) => name.includes(w)).length * 2;
    if (name.startsWith(words[0])) score += 2;
    scored.push([score + rank(it), it]);
  }
  return scored.sort((a, b) => b[0] - a[0]).map((x) => x[1]);
}

function rank(it: CatalogItem) {
  return it.st.length * 0.8 + (it.src === "empaque" || it.src === "analisis" ? 1 : it.src === null ? -1 : 0);
}

/** Explicación de cada sello, en lenguaje simple. */
export const SEAL_EXPLAIN: Record<SealKey, string> = {
  azucares:
    "Tiene azúcar añadido en exceso (más del 10 % de sus calorías). El exceso de azúcar se asocia con sobrepeso, caries y mayor riesgo de diabetes tipo 2.",
  sodio:
    "Tiene sodio (sal) en exceso. El exceso de sodio sube la presión arterial y aumenta el riesgo de enfermedades del corazón y derrames. El máximo diario recomendado es 2.000 mg.",
  saturadas:
    "Tiene grasas saturadas en exceso (más del 10 % de sus calorías). Elevan el colesterol LDL (\"malo\") y el riesgo cardiovascular.",
  trans:
    "Tiene grasas trans, las más dañinas: suben el colesterol malo y bajan el bueno. Lo ideal es no consumirlas.",
  edulcorantes:
    "Contiene edulcorantes. La OMS no los recomienda para controlar el peso y no se aconsejan para niños.",
};

export const SOURCE_LABEL: Record<Exclude<SealSource, null>, string> = {
  empaque: "Sellos del empaque",
  analisis: "Calculado con la tabla nutricional",
  estimado: "Estimado con productos parecidos",
  natural: "Alimento natural o de un ingrediente",
};
