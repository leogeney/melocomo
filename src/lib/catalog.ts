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
  /** Los datos se contradicen: se muestra "Revisa el empaque" */
  duda?: 1;
  /** Tiene ficha nutricional en Open Food Facts */
  off?: 1;
  /** Foto de catálogo: letra de la tienda + número de la imagen ("o685195"); con "~" si es de otra presentación */
  f?: string;
  /** Por 100 g o ml: [kcal, azúcares g, sodio g, grasa saturada g, proteína g, fibra g] */
  t?: (number | null)[];
  /** Nutri-Score, de "a" a "e" */
  ns?: string;
  /** Grado de procesamiento NOVA, de 1 a 4 */
  nova?: number;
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

/** Código interno de tienda (productos pesados en caja): no es único en el mundo, no sirve para buscar fichas */
export const isInternalCode = (id: string) => /^2\d{7}$/.test(id) || /^2\d{10,12}$/.test(id);

/** Veredicto a partir de los sellos (mismo criterio que el análisis completo). */
export function verdictFromSeals(seals: SealKey[], src: SealSource): Verdict {
  if (src === null) return "sin-datos";
  if (seals.includes("trans")) return "evitar";
  const n = seals.filter((s) => s !== "edulcorantes").length;
  if (n >= 2) return "evitar";
  if (n === 1 || seals.includes("edulcorantes")) return "moderacion";
  return "bien";
}

export const norm = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9%]+/g, " ").trim();

/** Texto normalizado de cada producto, calculado una sola vez (el catálogo tiene decenas de miles) */
const index = new WeakMap<CatalogItem, { name: string; own: string; cat: string; hay: string; tight: string }>();
function indexed(it: CatalogItem) {
  let x = index.get(it);
  if (!x) {
    const name = norm(it.n);
    // Con espacios a los lados: así " cola" solo encuentra palabras que EMPIEZAN por "cola" (no "chocolate")
    const own = ` ${name} ${norm(it.b)} `;
    const cat = ` ${norm(it.c)} `;
    x = { name: ` ${name} `, own, cat, hay: ` ${name} ${norm(it.b)} ${norm(it.c)} `, tight: `${name} ${norm(it.b)}`.replace(/ /g, "") };
    index.set(it, x);
  }
  return x;
}

/** "galletas" también encuentra "galleta" */
const stem = (w: string) => (w.length > 4 && w.endsWith("es") ? w.slice(0, -2) : w.length > 3 && w.endsWith("s") ? w.slice(0, -1) : w);
const toWords = (term: string) => norm(term).split(" ").filter(Boolean);

/**
 * Búsqueda local: cada palabra debe ser el comienzo de una palabra del nombre, la marca o la categoría.
 * También acepta marcas escritas pegadas ("cocacola").
 */
export function searchCatalog(items: CatalogItem[], term: string): CatalogItem[] {
  const words = toWords(term);
  if (!words.length) {
    // Sin búsqueda: primero lo que se vende en más tiendas y tiene mejores datos
    return [...items].sort((a, b) => rank(b) - rank(a));
  }
  const stems = words.map((w) => ` ${stem(w)}`);
  const phrase = ` ${words.join(" ")}`;
  const tight = words.join("");
  const scored: [number, CatalogItem][] = [];
  const byCategory: [number, CatalogItem][] = [];
  for (const it of items) {
    const x = indexed(it);
    const all = stems.every((w) => x.hay.includes(w));
    if (!all && !(tight.length >= 6 && x.tight.includes(tight))) continue;
    const own = !all || stems.every((w) => x.own.includes(w));
    // Más arriba: frase completa, coincide al inicio del nombre, más palabras en el nombre, más tiendas, mejor fuente
    let score = stems.filter((w) => x.name.includes(w)).length * 2;
    if (x.hay.includes(phrase)) score += 3;
    if (x.name.startsWith(stems[0])) score += 2;
    // La palabra también es el nombre del pasillo ("huevos" en Lácteos y huevos): es el producto típico, no uno con ese sabor
    if (own && x.cat.includes(stems[0])) score += 2;
    (own ? scored : byCategory).push([score + rank(it), it]);
  }
  // Lo que solo coincide por la categoría se usa cuando no hay nada con ese nombre o marca
  return (scored.length ? scored : byCategory).sort((a, b) => b[0] - a[0]).map((x) => x[1]);
}

/** ¿Se llega de a → b con máximo `max` cambios de letra? (incluye letras invertidas) */
function near(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev2: number[] = [];
  let prev = Array.from({ length: b.length + 1 }, (_, k) => k);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) cur[j] = Math.min(cur[j], prev2[j - 2] + 1);
    }
    if (Math.min(...cur) > max) return max + 1;
    prev2 = prev;
    prev = cur;
  }
  return prev[b.length];
}

const vocab = new WeakMap<CatalogItem[], Map<string, number>>();
function vocabulary(items: CatalogItem[]) {
  let v = vocab.get(items);
  if (!v) {
    v = new Map();
    for (const it of items) for (const w of indexed(it).hay.split(" ")) if (w.length > 2) v.set(w, (v.get(w) ?? 0) + 1);
    vocab.set(items, v);
  }
  return v;
}

/** Corrige errores de escritura ("chocorramo" → "chocoramo"). Devuelve null si no hay nada que corregir. */
export function suggestTerm(items: CatalogItem[], term: string): string | null {
  const v = vocabulary(items);
  let changed = false;
  const fixed = toWords(term).map((w) => {
    if (w.length < 4 || /\d/.test(w) || [...v.keys()].some((k) => k.startsWith(stem(w)))) return w;
    const max = w.length >= 7 ? 2 : 1;
    let best: string | null = null;
    let score = -1;
    for (const [k, n] of v) {
      const d = near(w, k, max);
      if (d > max) continue;
      const s = (max + 1 - d) * 1000 + Math.min(n, 999);
      if (s > score) [best, score] = [k, s];
    }
    if (!best) return w;
    changed = true;
    return best;
  });
  return changed ? fixed.join(" ") : null;
}

function rank(it: CatalogItem) {
  return it.st.length * 0.8 + (it.f ? 2 : 0) + (it.f && !it.f.startsWith("~") ? 0.5 : 0) + (it.src === "empaque" || it.src === "analisis" ? 1 : it.src === null ? -1 : 0);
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
