/**
 * Consejos para un producto.
 * 1. Con IA: Gemini a través de Firebase AI Logic (requiere el proyecto de Firebase configurado).
 * 2. Sin IA (o si falla): consejos armados con reglas a partir del mismo análisis.
 * La IA recibe los datos ya calculados (sellos, nutrientes por porción) para no inventar números.
 */
import type { Analysis } from "./analyze";
import { cloud } from "./cloud";
import { displayName, type Product } from "./off";

export interface Advice {
  source: "ia" | "reglas";
  summary: string;
  tips: string[];
  swap?: string;
}

const fmt = (n: number, d = 1) => n.toLocaleString("es-CO", { maximumFractionDigits: d });

/** Datos compactos y verificables que se le pasan a la IA. */
export function adviceContext(p: Product, a: Analysis) {
  const n = p.nutriments ?? {};
  return {
    producto: displayName(p),
    marca: p.brands?.split(",")[0] ?? "",
    presentacion: p.quantity ?? "",
    porcion: a.serving ? `${a.serving} ${a.unit}` : "sin dato",
    veredicto: a.headline,
    sellos: a.seals.map((s) => s.text + (s.estimated ? " (estimado)" : "")),
    por_100: {
      kcal: n["energy-kcal_100g"],
      azucares_g: n.sugars_100g,
      sodio_mg: n.sodium_100g !== undefined ? Math.round(n.sodium_100g * 1000) : undefined,
      grasas_saturadas_g: n["saturated-fat_100g"],
      proteina_g: n.proteins_100g,
      fibra_g: n.fiber_100g,
    },
    ultraprocesado: p.nova_group === 4,
    nutriscore: p.nutriscore_grade,
    hallazgos: a.findings.map((f) => f.title),
    exento: a.exempt ?? null,
    ingredientes: (p.ingredients_text_es || p.ingredients_text || "").slice(0, 500),
  };
}

const PROMPT = (ctx: ReturnType<typeof adviceContext>) => `Eres un asesor de alimentación para personas en Colombia. Hablas en español colombiano, claro y cercano, sin regaños ni alarmismo.
Te paso el análisis de un producto empacado (datos de Open Food Facts y sellos según la Resolución 810 de 2021 y 2492 de 2022 de Minsalud).

Reglas:
- Usa SOLO los números del análisis; no inventes cifras.
- Da consejos prácticos: cuándo y cuánto consumirlo, con qué acompañarlo, cómo compensar en el resto del día.
- Sugiere UNA alternativa más sana y fácil de conseguir en una tienda o supermercado colombiano (genérica o de marca conocida).
- Nada de diagnósticos ni consejos médicos. Si aplica, menciona que niños, personas con diabetes o hipertensión deben tener más cuidado.
- Responde solo con JSON válido, sin texto extra, con esta forma:
{"resumen": "1 o 2 frases", "consejos": ["3 o 4 consejos cortos"], "alternativa": "1 frase"}

Análisis del producto:
${JSON.stringify(ctx, null, 1)}`;

/** Consejos con reglas: siempre disponibles, sin conexión a la IA. */
export function ruleAdvice(p: Product, a: Analysis): Advice {
  const keys = new Set(a.seals.map((s) => s.key));
  const n = p.nutriments ?? {};
  const tips: string[] = [];
  const serving = a.serving;
  const isDrink = a.isLiquid;

  if (keys.has("azucares")) {
    const g = n.sugars_100g ?? 0;
    const per = serving ? (g * serving) / 100 : undefined;
    tips.push(
      per !== undefined
        ? `Una porción trae unos ${fmt(per)} g de azúcar (≈ ${fmt(per / 4)} cucharaditas). Si lo tomas, que sea una vez y no todos los días.`
        : "Tiene mucho azúcar añadido: déjalo para ocasiones especiales, no para el día a día."
    );
    if (isDrink) tips.push("Para la sed, el agua o el agua con gas sin sabor cumplen igual y no suman azúcar.");
  }
  if (keys.has("sodio")) tips.push("Es alto en sodio: ese día baja la sal en las comidas y evita otros paquetes salados o embutidos.");
  if (keys.has("saturadas") || keys.has("trans"))
    tips.push("Acompáñalo con fruta o algo fresco en vez de otro producto frito o con crema; así no sumas más grasa.");
  if (keys.has("edulcorantes"))
    tips.push("Los edulcorantes no ayudan a bajar de peso a largo plazo y no se recomiendan para niños. Mejor ir bajando el gusto por lo muy dulce.");
  if (p.nova_group === 4) tips.push("Es ultraprocesado: procura que la base de tus comidas sean alimentos frescos (frutas, verduras, granos, huevos).");
  if (a.exempt) tips.push("Las bebidas hidratantes sirven después de ejercicio intenso o largo; para el día a día basta con agua.");
  if (!a.seals.length && a.verdict === "bien") {
    tips.push("No supera los límites de los sellos: es una buena opción dentro de una alimentación variada.");
    tips.push("Revisa igual la porción y combínalo con verduras o proteína para que la comida quede completa.");
  }
  if (tips.length < 3) tips.push("Compara con el empaque: si los sellos no coinciden, confía en lo que dice la etiqueta.");

  const swap = keys.has("azucares") && isDrink
    ? "Agua, agua con gas natural o un jugo de fruta hecho en casa sin azúcar."
    : keys.has("sodio") || keys.has("saturadas")
      ? "Maní o frutos secos sin sal, crispetas hechas en casa o fruta picada."
      : keys.has("azucares")
        ? "Fruta entera, yogur natural sin azúcar o un pedazo de bocadillo pequeño."
        : undefined;

  return {
    source: "reglas",
    summary: a.summary,
    tips: tips.slice(0, 4),
    swap,
  };
}

let modelPromise: Promise<{ generateContent: (p: string) => Promise<{ response: { text: () => string } }> } | null> | null = null;

/** Carga Firebase AI Logic solo si el proyecto está configurado (se importa aparte para no pesar en la carga inicial). */
function getModel() {
  if (!modelPromise) {
    modelPromise = (async () => {
      const c = await cloud();
      if (!c) return null;
      const { app } = c;
      const { getAI, getGenerativeModel, GoogleAIBackend } = await import("firebase/ai");
      const siteKey = import.meta.env.VITE_RECAPTCHA_ENTERPRISE_KEY;
      if (siteKey) {
        const { initializeAppCheck, ReCaptchaEnterpriseProvider } = await import("firebase/app-check");
        try {
          initializeAppCheck(app, { provider: new ReCaptchaEnterpriseProvider(siteKey), isTokenAutoRefreshEnabled: true });
        } catch {
          /* ya inicializado */
        }
      }
      const ai = getAI(app, { backend: new GoogleAIBackend() });
      return getGenerativeModel(ai, {
        model: import.meta.env.VITE_GEMINI_MODEL || "gemini-3.5-flash-lite",
        generationConfig: { temperature: 0.4, maxOutputTokens: 500, responseMimeType: "application/json" },
      });
    })().catch(() => null);
  }
  return modelPromise;
}

const memo = new Map<string, Promise<Advice>>();

/** Consejos con IA; si no hay IA o falla, devuelve los de reglas. */
export function getAdvice(p: Product, a: Analysis): Promise<Advice> {
  const key = `${p.code}|${a.verdict}|${a.seals.map((s) => s.key).join(",")}`;
  const hit = memo.get(key);
  if (hit) return hit;
  const run = (async (): Promise<Advice> => {
    const model = await getModel();
    if (!model) return ruleAdvice(p, a);
    try {
      const res = await model.generateContent(PROMPT(adviceContext(p, a)));
      const raw = res.response.text().replace(/^```(json)?|```$/g, "").trim();
      const j = JSON.parse(raw) as { resumen?: string; consejos?: string[]; alternativa?: string };
      if (!j.resumen || !Array.isArray(j.consejos) || !j.consejos.length) throw new Error("Respuesta incompleta");
      return { source: "ia", summary: j.resumen, tips: j.consejos.slice(0, 4).map(String), swap: j.alternativa };
    } catch {
      return ruleAdvice(p, a);
    }
  })();
  memo.set(key, run);
  return run;
}
