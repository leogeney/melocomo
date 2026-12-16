/**
 * Motor de análisis nutricional.
 *
 * Sellos según el perfil de nutrientes de la Resolución 810 de 2021,
 * modificada por la Resolución 2492 de 2022 (Minsalud, Colombia):
 *  - Sodio:            ≥ 1 mg/kcal y/o ≥ 300 mg/100 g (sólidos)
 *                      ≥ 1 mg/kcal (líquidos); bebidas sin energía: ≥ 40 mg/100 ml
 *  - Azúcares libres:  ≥ 10 % de la energía total
 *  - Grasas saturadas: ≥ 10 % de la energía total
 *  - Grasas trans:     ≥ 1 % de la energía total
 *  - Edulcorantes:     cualquier cantidad
 * Los sellos aplican solo si el nutriente fue añadido en la elaboración.
 *
 * Referencias diarias (adulto, dieta de 2.000 kcal, recomendaciones OMS):
 * azúcares libres < 50 g (ideal < 25 g), sodio < 2.000 mg,
 * grasas saturadas < 10 % energía (≈ 22 g), grasas trans < 1 % (≈ 2,2 g).
 */
import type { Product } from "./off";

export type SealKey = "azucares" | "sodio" | "saturadas" | "trans" | "edulcorantes";
export type Level = "alto" | "medio" | "bajo";
export type Verdict = "evitar" | "moderacion" | "bien" | "sin-datos";

export interface Seal {
  key: SealKey;
  text: string; // texto del octágono
  /** true cuando no se pudo confirmar en los ingredientes que el nutriente fue añadido */
  estimated: boolean;
  /** true cuando el sello viene del empaque (publicado por la tienda), no calculado */
  official?: boolean;
}

export interface Finding {
  key: SealKey | "fibra" | "proteina" | "ultraprocesado" | "nutriscore";
  level: Level;
  title: string;
  detail: string;
  good?: boolean;
}

export interface Analysis {
  seals: Seal[];
  findings: Finding[];
  verdict: Verdict;
  headline: string;
  summary: string;
  isLiquid: boolean;
  /** Motivo por el que el producto está exento del etiquetado frontal (si aplica) */
  exempt?: string;
  /** Nutrientes con valores imposibles que se ignoraron */
  suspicious: string[];
  unit: "g" | "ml";
  missing: string[];
  serving?: number;
}

export const DAILY = { sugar: 50, sugarIdeal: 25, sodiumMg: 2000, satFat: 22, transFat: 2.2 };

const SWEETENER_E = ["e420", "e421", "e950", "e951", "e952", "e953", "e954", "e955", "e957", "e959", "e960", "e961", "e962", "e964", "e965", "e966", "e967", "e968", "e969"];
const SWEETENER_WORDS = ["sucralosa", "aspartame", "aspartamo", "acesulfame", "acesulfamo", "sacarina", "ciclamato", "stevia", "estevia", "esteviol", "glucosidos de esteviol", "maltitol", "sorbitol", "xilitol", "eritritol", "neotame", "advantame", "edulcorante", "sucralose", "aspartame", "acesulfame", "saccharin", "cyclamate", "steviol", "sweetener"];
const SUGAR_WORDS = ["azucar", "jarabe", "sirope", "panela", "miel", "glucosa", "fructosa", "sacarosa", "dextrosa", "maltodextrina", "maltosa", "melaza", "almibar", "caramelo", "concentrado de jugo", "pulpa endulzada", "sugar", "syrup", "honey", "glucose", "fructose", "sucrose", "dextrose", "maltodextrin", "molasses"];
const SALT_WORDS = ["sal(?![a-z])", "sodio", "glutamato", "bicarbonato", "salmuera", "caldo", "sazonador", "cubo", "salsa de soya", "salsa inglesa", "salt(?![a-z])", "sodium", "monosodium"];
const FAT_WORDS = ["aceite", "grasa", "manteca", "mantequilla", "margarina", "crema de leche", "palma", "coco", "chocolate", "cacao", "queso", "tocino", "oil", "fat", "butter", "cream", "palm", "cocoa", "cheese", "shortening"];

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const hasWord = (text: string, words: string[]) => words.some((w) => new RegExp(`(^|[^a-z])${w}`).test(text));
const fmt = (n: number, d = 1) => n.toLocaleString("es-CO", { maximumFractionDigits: d });
const num = (v: unknown) => (typeof v === "number" && isFinite(v) ? v : typeof v === "string" && v.trim() !== "" && isFinite(+v) ? +v : undefined);

const SEAL_TEXT: Record<SealKey, string> = {
  azucares: "EXCESO EN AZÚCARES",
  sodio: "EXCESO EN SODIO",
  saturadas: "EXCESO EN GRASAS SATURADAS",
  trans: "EXCESO EN GRASAS TRANS",
  edulcorantes: "CONTIENE EDULCORANTE",
};

export function analyze(p: Product): Analysis {
  const n = p.nutriments ?? {};
  const suspicious: string[] = [];
  /** Descarta valores imposibles (errores de carga en Open Food Facts). */
  const sane = (v: number | undefined, max: number, label: string) => {
    if (v === undefined) return undefined;
    if (v < 0 || v > max) {
      suspicious.push(label);
      return undefined;
    }
    return v;
  };
  const kcal = sane(num(n["energy-kcal_100g"]), 900, "energía");
  const sugar = sane(num(n.sugars_100g), 100, "azúcares");
  const rawSodiumG = num(n.sodium_100g) ?? (num(n.salt_100g) !== undefined ? num(n.salt_100g)! / 2.5 : undefined);
  const sodiumG = sane(rawSodiumG, 39.4, "sodio"); // la sal pura tiene 39,4 g de sodio por 100 g
  const sodium = sodiumG !== undefined ? sodiumG * 1000 : undefined; // mg
  const sat = sane(num(n["saturated-fat_100g"]), 100, "grasas saturadas");
  const trans = sane(num(n["trans-fat_100g"]), 100, "grasas trans");
  const fiber = num(n.fiber_100g);
  const protein = num(n.proteins_100g);

  const cats = p.categories_tags ?? [];
  const isLiquid =
    cats.some((c) => /beverages|bebidas|drinks|juices|sodas|waters|milks/.test(c)) || /\d\s*(ml|l|cl)\b/i.test(p.quantity ?? "");
  const unit = isLiquid ? "ml" : "g";
  const per = `por 100 ${unit}`;

  const nameN = norm(`${p.product_name_es ?? ""} ${p.product_name ?? ""}`);
  const exempt = /gatorade|powerade|electrolit|hidratante|isotonic|suero oral/.test(nameN) || cats.includes("en:sports-drinks")
    ? "Las bebidas de hidratación para deportistas están exentas del etiquetado frontal (Res. 810 de 2021). Los sellos se muestran solo como referencia según los límites."
    : undefined;
  const ingredients = norm(p.ingredients_text_es || p.ingredients_text || "");
  const hasIngr = ingredients.length > 3;
  /**
   * Alimentos naturales o de un ingrediente (leche, huevos, arroz, harina, frutas…): su azúcar, grasa y sodio
   * son propios, no añadidos, así que sin lista de ingredientes no se les estima sello.
   */
  const natural =
    p.nova_group === 1 ||
    cats.some((c) => /^en:(milks|whole-milks|semi-skimmed-milks|skimmed-milks|cow-milks|eggs|rices|flours|corn-flours|legumes|nuts|fruits|vegetables|coffees|teas|waters|mineral-waters|spring-waters|plain-yogurts|rolled-oats|oat-flakes|cereal-grains|seeds|honeys|fresh-meats|fish)$/.test(c));
  const estimate = !hasIngr && !natural;
  const additives = (p.additives_tags ?? []).map((a) => a.replace(/^en:/, "").toLowerCase());

  const serving = num(p.serving_quantity);
  const perServing = (v: number) => (serving ? v * (serving / 100) : undefined);

  const missing: string[] = [];
  if (kcal === undefined && !suspicious.includes("energía")) missing.push("energía");
  if (sugar === undefined && !suspicious.includes("azúcares")) missing.push("azúcares");
  if (sodium === undefined && !suspicious.includes("sodio")) missing.push("sodio");
  if (sat === undefined && !suspicious.includes("grasas saturadas")) missing.push("grasas saturadas");

  const seals: Seal[] = [];
  const findings: Finding[] = [];
  const add = (key: SealKey, estimated: boolean) => seals.push({ key, text: SEAL_TEXT[key], estimated });
  const servingNote = (v: number | undefined, unitLabel: string, ref: number) =>
    v !== undefined ? ` Una porción (${fmt(serving!, 0)} ${unit}) aporta ${fmt(v)} ${unitLabel}, el ${fmt((v / ref) * 100, 0)} % del máximo diario recomendado.` : "";

  // --- Azúcares ---
  if (sugar !== undefined && kcal) {
    const pct = ((sugar * 4) / kcal) * 100;
    const added = hasWord(ingredients, SUGAR_WORDS);
    if (pct >= 10 && (added || estimate)) add("azucares", !hasIngr);
    const level: Level = pct >= 10 && (added || estimate) ? "alto" : sugar >= 5 ? "medio" : "bajo";
    const tsp = sugar / 4;
    findings.push({
      key: "azucares",
      level,
      title: `${fmt(sugar)} g de azúcar ${per} (≈ ${fmt(tsp)} cucharaditas)`,
      detail:
        level === "alto"
          ? `${pct >= 95 ? "Prácticamente todas sus calorías vienen" : `El ${fmt(pct, 0)} % de sus calorías viene`} del azúcar (el límite del sello es 10 %). Consumir azúcar añadido en exceso se asocia con sobrepeso, caries y mayor riesgo de diabetes tipo 2.${servingNote(perServing(sugar), "g", DAILY.sugar)}`
          : !added && sugar >= 5 && (hasIngr || natural)
            ? "No tiene azúcar añadido en los ingredientes; el azúcar viene del propio alimento (leche, fruta), que no cuenta para el sello."
            : "Bajo en azúcar.",
    });
  }

  // --- Sodio ---
  if (sodium !== undefined) {
    const perKcal = kcal ? sodium / kcal : undefined;
    const noEnergyDrink = isLiquid && (kcal ?? 0) < 4;
    const over = noEnergyDrink ? sodium >= 40 : (perKcal !== undefined && perKcal >= 1) || (!isLiquid && sodium >= 300);
    const added = hasWord(ingredients, SALT_WORDS) || additives.some((a) => /^e(500|621|331|339|450|452)/.test(a));
    if (over && (added || estimate)) add("sodio", !hasIngr);
    const level: Level = over && (added || estimate) ? "alto" : sodium >= 120 ? "medio" : "bajo";
    findings.push({
      key: "sodio",
      level,
      title: `${fmt(sodium, 0)} mg de sodio ${per}`,
      detail:
        level === "alto"
          ? `Supera el límite del sello${perKcal !== undefined ? ` (${fmt(perKcal, 2)} mg por caloría; el límite es 1)` : ""}. El exceso de sodio sube la presión arterial y aumenta el riesgo de enfermedades del corazón y derrames.${servingNote(perServing(sodium), "mg", DAILY.sodiumMg)}`
          : level === "medio"
            ? "Sodio moderado; cuenta dentro del total del día (máximo 2.000 mg)."
            : "Bajo en sodio.",
    });
  }

  // --- Grasas saturadas ---
  if (sat !== undefined && kcal) {
    const pct = ((sat * 9) / kcal) * 100;
    const added = hasWord(ingredients, FAT_WORDS);
    const over = pct >= 10 && (added || estimate);
    if (over) add("saturadas", !hasIngr);
    findings.push({
      key: "saturadas",
      level: over ? "alto" : sat >= 1.5 ? "medio" : "bajo",
      title: `${fmt(sat)} g de grasas saturadas ${per}`,
      detail: over
        ? `El ${fmt(pct, 0)} % de sus calorías viene de grasa saturada (límite 10 %). Eleva el colesterol LDL ("malo") y el riesgo cardiovascular.${servingNote(perServing(sat), "g", DAILY.satFat)}`
        : "Dentro de lo razonable en grasas saturadas.",
    });
  }

  // --- Grasas trans ---
  if (trans !== undefined && kcal && trans > 0) {
    const pct = ((trans * 9) / kcal) * 100;
    const over = pct >= 1;
    if (over) add("trans", !hasIngr);
    findings.push({
      key: "trans",
      level: over ? "alto" : "medio",
      title: `${fmt(trans, 2)} g de grasas trans ${per}`,
      detail: over
        ? "Las grasas trans son las más dañinas: suben el colesterol malo y bajan el bueno. Lo ideal es no consumirlas."
        : "Tiene trazas de grasas trans; mejor si es cero.",
    });
  }
  if (hasIngr && /parcialmente hidrogenad/.test(ingredients) && !seals.some((s) => s.key === "trans")) {
    findings.push({
      key: "trans",
      level: "alto",
      title: "Contiene aceites parcialmente hidrogenados",
      detail: "Son la principal fuente de grasas trans industriales, las más perjudiciales para el corazón.",
    });
  }

  // --- Edulcorantes ---
  const sweetKnown = additives.some((a) => SWEETENER_E.includes(a)) || hasWord(ingredients, SWEETENER_WORDS);
  // Sin ingredientes, un "zero / sin azúcar / light" casi siempre está endulzado con edulcorantes
  const sweetGuess =
    !sweetKnown && !hasIngr && !additives.length && /(^|[^a-z])(zero|cero|sin azucar|0 ?% azucar|light|diet)([^a-z]|$)/.test(nameN);
  const sweet = sweetKnown || sweetGuess;
  if (sweet) {
    add("edulcorantes", sweetGuess);
    findings.push({
      key: "edulcorantes",
      level: "medio",
      title: "Contiene edulcorantes",
      detail:
        "La OMS no recomienda los edulcorantes para controlar el peso: no muestran beneficio a largo plazo. Mantienen el gusto por lo muy dulce y no se recomiendan para niños.",
    });
  }

  // --- Procesamiento y Nutri-Score ---
  if (p.nova_group === 4) {
    findings.push({
      key: "ultraprocesado",
      level: "alto",
      title: "Ultraprocesado (NOVA 4)",
      detail:
        "Es un producto industrial con ingredientes y aditivos que no usarías en tu cocina. Comer muchos ultraprocesados se asocia con obesidad, diabetes y enfermedades cardiovasculares.",
    });
  } else if (p.nova_group === 1) {
    findings.push({ key: "ultraprocesado", level: "bajo", good: true, title: "Alimento natural o mínimamente procesado", detail: "Pocos o ningún ingrediente añadido." });
  }
  const ns = p.nutriscore_grade?.toLowerCase();
  if (ns && "abcde".includes(ns) && ns.length === 1) {
    findings.push({
      key: "nutriscore",
      level: ns <= "b" ? "bajo" : ns === "c" ? "medio" : "alto",
      good: ns <= "b",
      title: `Nutri-Score ${ns.toUpperCase()}`,
      detail: ns <= "b" ? "Buena calidad nutricional general." : ns === "c" ? "Calidad nutricional media." : "Calidad nutricional baja.",
    });
  }

  // --- Lo bueno ---
  if (fiber !== undefined && fiber >= 6)
    findings.push({ key: "fibra", level: "bajo", good: true, title: `Alto en fibra: ${fmt(fiber)} g ${per}`, detail: "La fibra ayuda a la digestión y da saciedad." });
  if (protein !== undefined && protein >= 10 && !isLiquid)
    findings.push({ key: "proteina", level: "bajo", good: true, title: `Buena fuente de proteína: ${fmt(protein)} g ${per}`, detail: "Ayuda a sentirse lleno y a mantener los músculos." });

  // --- Sellos del empaque (publicados por la tienda) mandan sobre los calculados ---
  const official = p.official_seals;
  if (official && Object.keys(official).length) {
    const ORDER: SealKey[] = ["azucares", "sodio", "saturadas", "trans", "edulcorantes"];
    const computed = new Set(seals.map((x) => x.key));
    seals.length = 0;
    for (const k of ORDER) {
      const v = official[k];
      if (v === true || (v === undefined && computed.has(k))) seals.push({ key: k, text: SEAL_TEXT[k], estimated: v === undefined, official: v === true });
    }
    for (const f of findings) {
      const v = official[f.key as SealKey];
      if (v === true && f.level !== "alto") {
        f.level = "alto";
        f.detail = `El empaque lleva el sello de advertencia. ${f.detail}`;
      } else if (v === false && f.level === "alto" && f.key !== "trans") {
        f.level = "medio";
        f.detail = "El empaque no lleva este sello; según la tabla está cerca del límite.";
      }
    }
    if (official.edulcorantes && !findings.some((f) => f.key === "edulcorantes"))
      findings.push({
        key: "edulcorantes",
        level: "medio",
        title: "Contiene edulcorantes",
        detail: "Según el sello del empaque. La OMS no los recomienda para controlar el peso y no son aconsejables para niños.",
      });
  }

  // --- Veredicto ---
  const hasSweet = seals.some((x) => x.key === "edulcorantes");
  let points = seals.filter((s) => s.key !== "edulcorantes").length + (hasSweet ? 1 : 0);
  if (seals.some((s) => s.key === "trans")) points += 2;
  if (p.nova_group === 4) points += 1;
  if (ns === "d") points += 1;
  if (ns === "e") points += 2;
  if (ns === "a") points -= 1.5;
  if (ns === "b") points -= 0.5;

  let verdict: Verdict;
  if (missing.length >= 3 && !hasSweet && !(official && Object.keys(official).length)) verdict = "sin-datos";
  else if (points >= 3 || seals.some((s) => s.key === "trans")) verdict = "evitar";
  else if (points >= 1) verdict = "moderacion";
  // Con un sello o más nunca es "buena opción", aunque el Nutri-Score sea bueno
  else verdict = seals.length ? "moderacion" : "bien";

  const sealNames = seals.map((s) => s.text.replace(/^EXCESO EN |^CONTIENE /, "").toLowerCase());
  const list = sealNames.length > 1 ? `${sealNames.slice(0, -1).join(", ")} y ${sealNames[sealNames.length - 1]}` : sealNames[0];

  const headline = {
    evitar: "Mejor evítalo",
    moderacion: "Cómelo de vez en cuando",
    bien: "Buena opción",
    "sin-datos": "Faltan datos para decidir",
  }[verdict];

  const summary =
    verdict === "sin-datos"
      ? `Open Food Facts no tiene la tabla nutricional completa de este producto (falta: ${missing.join(", ")}). Revisa los sellos en el empaque.`
      : seals.length
        ? `Tiene ${seals.length === 1 ? "sello" : `${seals.length} sellos`} de advertencia: ${list}.${verdict === "evitar" ? " No es buena idea consumirlo con frecuencia." : " Puedes comerlo, pero no a diario."}`
        : verdict === "bien"
          ? "No supera ningún límite de los sellos de advertencia."
          : "No lleva sellos, pero su calidad nutricional general no es la mejor.";

  return { seals, findings, verdict, headline, summary, isLiquid, exempt, unit, missing, suspicious, serving };
}
