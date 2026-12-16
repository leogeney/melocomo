/**
 * Cliente de Open Food Facts (base abierta, con productos de Colombia).
 * Docs: https://openfoodfacts.github.io/openfoodfacts-server/api/
 * La API permite CORS, así que se llama directo desde el navegador.
 * Límite de búsquedas: ~10 por minuto por IP → se usa debounce + caché.
 */

export interface Nutriments {
  "energy-kcal_100g"?: number;
  sugars_100g?: number;
  sodium_100g?: number; // en gramos
  salt_100g?: number;
  "saturated-fat_100g"?: number;
  "trans-fat_100g"?: number;
  fat_100g?: number;
  proteins_100g?: number;
  fiber_100g?: number;
  carbohydrates_100g?: number;
}

export interface Product {
  code: string;
  product_name?: string;
  product_name_es?: string;
  brands?: string;
  quantity?: string;
  image_front_small_url?: string;
  image_front_url?: string;
  nutriments?: Nutriments;
  nova_group?: number;
  nutriscore_grade?: string;
  additives_tags?: string[];
  ingredients_text_es?: string;
  ingredients_text?: string;
  categories_tags?: string[];
  serving_quantity?: number | string;
  serving_size?: string;
  completeness?: number;
  unique_scans_n?: number;
  last_modified_t?: number;
  /** Sellos tal como aparecen en el empaque, publicados por la tienda (D1). true = lleva el sello */
  official_seals?: Partial<Record<"azucares" | "edulcorantes" | "sodio" | "trans" | "saturadas", boolean>>;
  /** Tiendas donde se vende (catálogo propio) */
  stores?: string[];
  /** Grupo de la app (catálogo propio), p. ej. "Bebidas" */
  group?: string;
}

const BASE = "https://world.openfoodfacts.org";
const FIELDS = [
  "code",
  "product_name",
  "product_name_es",
  "brands",
  "quantity",
  "image_front_small_url",
  "image_front_url",
  "nutriments",
  "nova_group",
  "nutriscore_grade",
  "additives_tags",
  "ingredients_text_es",
  "ingredients_text",
  "categories_tags",
  "serving_quantity",
  "serving_size",
].join(",");
const SEARCH_FIELDS = FIELDS + ",completeness,unique_scans_n,last_modified_t";

const cache = new Map<string, Promise<unknown>>();
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Caché en el navegador por 24 h: menos peticiones a Open Food Facts (tiene límite por minuto). */
const DAY = 24 * 60 * 60 * 1000;
function readStore<T>(url: string): T | undefined {
  try {
    const raw = localStorage.getItem(`off:${url}`);
    if (!raw) return undefined;
    const { t, v } = JSON.parse(raw) as { t: number; v: T };
    return Date.now() - t < DAY ? v : undefined;
  } catch {
    return undefined;
  }
}
function writeStore(url: string, v: unknown) {
  try {
    localStorage.setItem(`off:${url}`, JSON.stringify({ t: Date.now(), v }));
  } catch {
    /* almacenamiento lleno o bloqueado: se sigue sin caché */
  }
}

/**
 * GET con caché y reintentos. Open Food Facts responde 429/503 sin cabeceras CORS cuando
 * se pasa el límite, y el navegador lo ve como "Failed to fetch": se reintenta con espera.
 * La señal de cancelación no se pasa al fetch compartido para que una vista no cancele a otra.
 */
/** Versión publicada sin acceso a sitios externos (VITE_OFFLINE=1): no consulta Open Food Facts */
export const OFFLINE = import.meta.env.VITE_OFFLINE === "1";

function getJSON<T>(url: string, signal?: AbortSignal, persist = false): Promise<T> {
  if (OFFLINE) return Promise.reject(new Error("Esta versión no consulta Open Food Facts."));
  if (signal?.aborted) return Promise.reject(new DOMException("Cancelado", "AbortError"));
  const stored = persist ? readStore<T>(url) : undefined;
  if (stored !== undefined) return Promise.resolve(stored);
  let p = cache.get(url) as Promise<T> | undefined;
  if (!p) {
    p = (async () => {
      let last: Error = new Error("Sin respuesta");
      for (const wait of [0, 1500, 4000]) {
        if (wait) await sleep(wait);
        try {
          const r = await fetch(url);
          if (r.status === 404) return (await r.json().catch(() => ({ status: 0 }))) as T;
          if (r.ok) {
            const v = (await r.json()) as T;
            if (persist) writeStore(url, v);
            return v;
          }
          last = new Error(r.status === 429 ? "Muchas consultas seguidas. Espera unos segundos." : `Error ${r.status} consultando Open Food Facts`);
        } catch {
          last = new Error("Open Food Facts no responde. Revisa tu conexión o intenta en unos segundos.");
        }
      }
      throw last;
    })();
    cache.set(url, p);
    p.catch(() => cache.delete(url));
  }
  if (!signal) return p;
  return new Promise<T>((resolve, reject) => {
    signal.addEventListener("abort", () => reject(new DOMException("Cancelado", "AbortError")), { once: true });
    p!.then(resolve, reject);
  });
}

export const displayName = (p: Product) =>
  p.product_name_es?.trim() || p.product_name?.trim() || "Producto sin nombre";

/**
 * Buscador nuevo de Open Food Facts (search-a-licious). No envía cabeceras CORS,
 * así que pasa por /offsearch: el proxy de Vite en desarrollo y una Cloud Function en Firebase.
 */
const SEARCH = import.meta.env.VITE_SEARCH_BASE || "/offsearch";

type Hit = Omit<Product, "brands"> & { brands?: string | string[] };
const normalize = (h: Hit): Product => ({ ...h, brands: Array.isArray(h.brands) ? h.brands.join(", ") : h.brands });

async function salSearch(q: string, size: number, signal?: AbortSignal, sort?: string): Promise<Product[]> {
  const params = new URLSearchParams({ q, page_size: String(size), fields: SEARCH_FIELDS });
  if (sort) params.set("sort_by", sort);
  const data = await getJSON<{ hits?: Hit[] }>(`${SEARCH}/search?${params}`, signal);
  return (data.hits ?? []).filter((p) => p.code).map(normalize);
}

const quote = (s: string) => s.replace(/["\\:()[\]]/g, " ").trim();
const plain = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

export const hasPhoto = (p: Product) => Boolean(p.image_front_small_url || p.image_front_url);
export const hasNutrition = (p: Product) => p.nutriments?.["energy-kcal_100g"] !== undefined || p.nutriments?.sugars_100g !== undefined;

export interface SearchResult {
  /** Con foto, nombre coherente y tabla nutricional, ordenados por relevancia y calidad */
  products: Product[];
  /** Coinciden pero no tienen tabla nutricional (no se pueden analizar) */
  incomplete: Product[];
}

/**
 * Búsqueda por nombre o marca, solo productos vendidos en Colombia.
 * Open Food Facts es colaborativa y trae fichas basura (sin foto, nombre mal puesto, duplicados),
 * así que aquí se filtran y ordenan antes de mostrarlas.
 */
export async function searchProducts(term: string, signal?: AbortSignal): Promise<SearchResult> {
  const hits = await salSearch(`${quote(term)} countries_tags:"en:colombia" completeness:[0.25 TO 2]`, 60, signal);
  return rankHits(hits, term);
}

/** Filtra, ordena y quita duplicados de los resultados del buscador (función pura, probada en tests). */
export function rankHits(hits: Product[], term: string, featured: Set<string> = new Set()): SearchResult {
  const now = Date.now() / 1000;
  const words = plain(term).split(" ").filter((w) => w.length > 1);

  const scored = hits
    .map((p) => {
      const name = plain(displayName(p));
      const brand = plain(p.brands ?? "");
      if (!hasPhoto(p) || name === "producto sin nombre" || name.length < 2) return null;
      const inName = (w: string) => name.includes(w) || (w.length >= 5 && name.includes(w.slice(0, -1)));
      const nm = words.filter(inName).length / words.length;
      const bm = words.filter((w) => brand.includes(w)).length / words.length;
      const c = p.completeness ?? 0;
      // Las palabras que no son la marca (ej. "kumis" en "kumis alpina") tienen que estar en el nombre
      const productWords = words.filter((w) => !brand.includes(w));
      if (productWords.length > 0) {
        if (!productWords.every(inName)) return null;
      } else if (nm < 0.5 && c < 0.55) {
        // Solo buscó la marca: fichas con nombre raro solo si son confiables
        return null;
      }
      // Fichas actualizadas hace poco: más probable que sea la presentación que hoy está en la tienda
      const ageYears = p.last_modified_t ? (now - p.last_modified_t) / 31557600 : 6;
      const fresh = ageYears < 2 ? 1.5 : ageYears < 4 ? 0.5 : 0;
      const score =
        nm * 4 + bm + c * 2 + Math.log1p(p.unique_scans_n ?? 0) + (hasNutrition(p) ? 2 : 0) + fresh + (featured.has(p.code) ? 3 : 0);
      return { p, score, key: `${name}|${plain(p.quantity ?? "")}` };
    })
    .filter((x): x is { p: Product; score: number; key: string } => x !== null)
    .sort((a, b) => b.score - a.score);

  // Sin duplicados: misma ficha con mismo nombre y presentación → se queda la mejor
  const seen = new Set<string>();
  const unique = scored.filter((x) => (seen.has(x.key) ? false : (seen.add(x.key), true))).map((x) => x.p);

  return { products: unique.filter(hasNutrition), incomplete: unique.filter((p) => !hasNutrition(p)) };
}

/** Producto por código de barras (EAN). Este endpoint sí permite CORS. */
export async function getProduct(code: string, signal?: AbortSignal): Promise<Product | null> {
  try {
    const data = await getJSON<{ status: number; product?: Hit }>(
      `${BASE}/api/v2/product/${encodeURIComponent(code)}?fields=${FIELDS}`,
      signal,
      true
    );
    return data.status === 1 && data.product ? normalize({ ...data.product, code }) : null;
  } catch (e) {
    if (String((e as Error).message).includes("404")) return null;
    throw e;
  }
}

/** Alternativas con Nutri-Score A o B: de la categoría más específica a la más general, en Colombia. */
export async function betterAlternatives(p: Product, signal?: AbortSignal): Promise<Product[]> {
  const cats = [...(p.categories_tags ?? [])].filter((c) => c.startsWith("en:")).reverse();
  for (const cat of cats) {
    const q = `categories_tags:"${cat}" AND countries_tags:"en:colombia" AND nutriscore_grade:(a OR b)`;
    const r = (await salSearch(q, 24, signal, "-unique_scans_n")).filter((x) => x.code !== p.code && hasPhoto(x) && hasNutrition(x));
    if (r.length >= 2 || cat === cats[cats.length - 1]) return r.slice(0, 8);
  }
  return [];
}

/**
 * El buscador no trae ingredientes, aditivos ni NOVA, que hacen falta para los sellos
 * (edulcorantes, azúcar añadido…). Pide la ficha completa de cada producto, 3 a la vez.
 */
export async function enrich(
  products: Product[],
  onEach: (p: Product) => void,
  signal?: AbortSignal,
  onFail?: (p: Product) => void
) {
  const queue = [...products];
  const worker = async () => {
    while (queue.length && !signal?.aborted) {
      const base = queue.shift()!;
      try {
        const full = await getProduct(base.code, signal);
        if (signal?.aborted) return;
        if (full) onEach({ ...base, ...full, image_front_small_url: full.image_front_small_url || base.image_front_small_url });
        else onFail?.(base);
      } catch {
        if (!signal?.aborted) onFail?.(base); // se queda con los datos del buscador
      }
    }
  };
  await Promise.all([worker(), worker(), worker()]);
}
