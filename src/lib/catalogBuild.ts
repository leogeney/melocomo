/**
 * Arma el catálogo a partir de lo que publican las tiendas (nombre, marca, categoría, código de barras
 * y, en D1, los sellos del empaque). Funciones puras: se prueban en __tests__/catalogBuild.test.ts.
 */
import type { SealKey } from "./analyze";
import type { CatalogItem, SealSource } from "./catalog";

export interface RawProduct {
  e: string;
  n: string;
  b?: string;
  cat?: string;
  /** D1: "Si"/"No" por sello */
  s?: Partial<Record<SealKey, string>>;
  ing?: string;
  u?: string;
  v?: string;
}

const deaccent = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "");
const low = (s: string) => deaccent(s).toLowerCase();

/** Palabras que van en minúscula dentro del nombre */
const SMALL = new Set(["de", "del", "la", "las", "el", "los", "con", "sin", "y", "en", "a", "al", "x", "para", "por"]);
const UPPER = new Set(["uht", "bbq", "aaa", "aa", "pet", "ml", "pan", "y"]);

/** "Gaseosa COCA COLA original (1500  ml)" → "Gaseosa Coca Cola Original" */
export function titleCase(s: string): string {
  return s
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((w, i) => {
      const bare = deaccent(w).replace(/[^a-z]/g, "");
      if (i > 0 && SMALL.has(bare)) return w;
      if (UPPER.has(bare) && bare !== "pan" && bare !== "y") return w.toUpperCase();
      return w.charAt(0).toUpperCase() + w.slice(1);
    })
    .join(" ");
}

const fmtNum = (n: number) => n.toLocaleString("es-CO", { maximumFractionDigits: 2 });

/** Extrae la presentación del nombre y la normaliza: "(1500  ml)" → "1,5 L", "200 Grs" → "200 g" */
export function splitSize(name: string): { name: string; size: string } {
  let size = "";
  let rest = name;
  const units: [RegExp, (n: number) => string][] = [
    [/(\d+(?:[.,]\d+)?)\s*(ml|mililitros?|cc)\b/i, (n) => (n >= 1000 ? `${fmtNum(n / 1000)} L` : `${fmtNum(n)} ml`)],
    [/(\d+(?:[.,]\d+)?)\s*(l|lt|lts|litros?)\b/i, (n) => `${fmtNum(n)} L`],
    [/(\d+(?:[.,]\d+)?)\s*(kg|kilos?|kilogramos?)\b/i, (n) => `${fmtNum(n)} kg`],
    [/(\d+(?:[.,]\d+)?)\s*(g|gr|grs|gramos?)\b/i, (n) => (n >= 1000 ? `${fmtNum(n / 1000)} kg` : `${fmtNum(n)} g`)],
    [/(\d+)\s*(und|unds|unidades|un)\b/i, (n) => `${n} und`],
  ];
  for (const [re, f] of units) {
    const m = rest.match(re);
    if (m) {
      size = f(parseFloat(m[1].replace(",", ".")));
      rest = rest.replace(m[0], " ");
      break;
    }
  }
  // Multiempaques: "x6und", "x 12 unds", "x2und"
  const pack = rest.match(/\bx\s?(\d+)\s*(und|unds|unidades|un)?\b/i);
  if (pack) {
    // En las tiendas la medida del paréntesis es el total del paquete: "x18und (4230 ml)" → "18 und · 4,23 L"
    size = size && !/und$/.test(size) ? `${pack[1]} und · ${size}` : `${pack[1]} und`;
    rest = rest.replace(pack[0], " ");
  }
  rest = rest
    .replace(/\(\s*\)|\(\s*$|\s*\)/g, " ")
    .replace(/precio especial|marca exclusiva|marca propia|exito marca propia|obsequio/gi, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[-,.\s]+$/, "");
  return { name: rest, size };
}

/** Abreviaturas de las tiendas (Olímpica corta nombres) */
const ABBR: [RegExp, string][] = [
  [/\bqso\b/gi, "queso"],
  [/\byog\b/gi, "yogur"],
  [/\bfr rojos\b/gi, "frutos rojos"],
  [/\bcond\b/gi, "condensada"],
  [/\bsaz\.?(?=\s)/gi, "sazonador"],
  [/\bsaboriz\b/gi, "saborizada"],
  [/\bdeslact\b/gi, "deslactosada"],
  [/\bsemid\b/gi, "semidescremada"],
  [/\bchoc\b/gi, "chocolate"],
  [/\bcong\b/gi, "congelado"],
  [/\bimp\b/gi, "importado"],
  [/#/g, "ñ"],
];

export function cleanName(raw: string): { name: string; size: string } {
  let r = raw;
  for (const [re, to] of ABBR) r = r.replace(re, to);
  // Prefijos de oferta: "Of 2 Leche…", "Oferta Doria…", "Precio Especial…"
  r = r.replace(/^\s*(of\s*\d*|oferta|precio especial|pague \d+ lleve \d+|lleve \d+ pague \d+)\s+/i, "");
  const { name, size } = splitSize(r);
  return { name: titleCase(name.replace(/\s+x$/i, "").replace(/\s*\+\s*$/, "")), size };
}

/** Palabras con límites (evita que "chocolate" contenga "te" o "tres" contenga "res") */
const w = (words: string) => new RegExp(`(^|[^a-z])(${words})($|[^a-z])`);

const RULES: [string, RegExp][] = [
  // Primero los tipos de producto, al final los ingredientes sueltos ("papas de pollo" es snack, no carne)
  ["Congelados y preparados", w("helado|helados|paleta|congelado|congelada|congelados|lasagna|lasana|pizza|nuggets?|empanadas?|deditos|pastelito|pastelitos|croquetas?|apanados?|papa francesa|combo|almuerzo|sushi|pollo asado")],
  ["Galletas y ponqués", w("galleta|galletas|ponque|ponques|brownie|brownies|torta|tortas|wafer|wafers|chocoramo|gansito|muffins?|bizcocho|alfajor|alfajores|mantecada")],
  ["Bebidas", w("gaseosa|soda|agua|aguas|bebida|bebidas|jugo|jugos|nectar|refresco|malta|te|infusion|aromatica|hidratante|energizante|isotonica|limonada|kombucha|cafe listo|cold brew|tampico|frutto")],
  ["Snacks y paquetes", w("pasabocas?|snacks?|papas|chips|platanitos?|nachos|todito|detodito|cheetos|doritos|tostacos|boliqueso|chicharron|chicharrin|crispetas|mani|nueces|nuez|almendras|marañon|maranon|frutos secos|tostitos|rosquitas|yupi|choclitos|natuchips|margarita")],
  ["Desayuno y cereales", w("cereal|cereales|granola|hojuelas|corn flakes|zucaritas|chocapic|choco krispis|froot loops|milo|cocoa|chocolate de mesa|barra de cereal|barras de cereal|barra energetica|cafe|tinto")],
  ["Dulces y chocolates", w("chocolate|chocolates|chocolatina|chocolatinas|bombon|bombones|confite|confites|gomitas?|caramelos?|chicles?|masmelos?|bocadillo|turron|chupetas?|golosinas?|nucita|nutella|leche condensada|panelitas?|cocadas?|dulce de leche|dulces tipicos|mermelada")],
  ["Lácteos y huevos", w("leche|leches|yogur|yogurt|yogures|kumis|queso|quesos|quesito|mantequilla|crema de leche|huevo|huevos|kefir|arequipe|avena|postre|cuajada|suero|esparcible|margarina|lactea|lacteo")],
  ["Panadería", w("pan|panes|tajado|tostadas?|mogolla|mogollas|arepa|arepas|tortillas?|calado|pandebono|almojabana|croissant|baguette|baguetton|roscon|buñuelos?|levadura")],
  ["Salsas y condimentos", w("salsa|salsas|mayonesa|ketchup|mostaza|vinagre|condimento|condimentos|sazonador|caldo|caldos|cubos?|especias?|aderezo|adobo|sal|pimienta|comino|canela|oregano|laurel|paprika|curry|color|ajinomoto|sopa|sopas|crema de|base")],
  ["Carnes, embutidos y pescado", w("pollo|pechuga|muslos?|alas|carne|res|cerdo|pescado|tilapia|salmon|camaron|camarones|mariscos?|atun|sardinas?|salchicha|salchichas|jamon|mortadela|chorizo|chorizos|tocineta|salami|salchichon|butifarra|morcilla|chuleta|costilla|lomo|milanesa|hamburguesa|carne molida|pavo|filete")],
  ["Despensa", w("pasta|pastas|spaghetti|espagueti|fideos|macarron|macarrones|arroz|lenteja|lentejas|frijol|frijoles|garbanzo|garbanzos|aceite|aceites|harina|harinas|azucar|panela|enlatado|conserva|aceitunas|vinagre")],
  ["Frutas y verduras", w("banano|bananos|manzana|manzanas|pera|uva|uvas|naranja|naranjas|mandarina|limon|limones|mango|papaya|pina|sandia|melon|fresa|fresas|mora|aguacate|tomate|cebolla|cebollas|papa|papas criolla|zanahoria|lechuga|brocoli|pepino|pimenton|ajo|cilantro|perejil|yuca|platano|arracacha|ahuyama|habichuela|repollo|espinaca|apio|champinon|champinones|fruta|frutas|verdura|verduras|hortaliza|ensalada")],
];

const AMBIGUOUS = new Set(["chocolate", "crema", "barra", "barras", "te", "mix", "dulce", "dulces", "salsa", "base", "sopa", "bebida", "pan"]);

/** Categoría de la app: primero por el nombre; si no alcanza, por la categoría de la tienda */
export function appCategory(name: string, storeCat = ""): string {
  const n = low(name);
  // 1) La primera palabra suele decir qué es: "Leche chocolate…", "Condimento nuez…", "Arepas de queso…"
  const first = n.split(/[^a-z]+/).filter(Boolean)[0] ?? "";
  // Palabras ambiguas como primera palabra ("chocolate de mesa", "crema de leche", "barra de cereal") se resuelven con el nombre completo
  if (!AMBIGUOUS.has(first)) for (const [cat, re] of RULES) if (re.test(first)) return cat;
  // 2) El nombre completo
  for (const [cat, re] of RULES) if (re.test(n)) return cat;
  // 3) La categoría de la tienda
  const c = low(storeCat);
  for (const [cat, re] of RULES) if (re.test(c)) return cat;
  return "Despensa";
}

/** Descarta lo que no es comida ni bebida (aseo, cuidado personal, mascotas, licores…) */
export function isFood(name: string, storeCat = ""): boolean {
  const t = low(`${name} ${storeCat}`);
  return !/detergente|jabon|limpia|desinfect|blanqueador|suavizante|lavaloza|papel higien|servillet|toalla|pañal|panal|panito|pañito|shampoo|champu|acondicionador|crema dental|cepillo|desodorante|afeitar|toallita|protector solar|bloqueador|maquillaje|perfum|colonia|mascota|perro|gato|concentrado para|arena para|insectic|ambientador|bolsa de basura|papel aluminio|vinilpel|encendedor|vela|pila|bombillo|cerveza|aguardiente|whisky|vino |\bron\b|vodka|tequila|licor|cigarr|vapeador|preservativo|condon|algodon|copito|tampon|esponja|guante|trapero|escoba|recogedor|desechable|pitillo|marcador|cuaderno|juguete|pompon|matera|abono|resaltador|pelikan|balanza|textmarker|termo|lonchera|recipiente|tupper/.test(t) && !/(^|[^a-z])(flor|flores|rosas|bouquet)($|[^a-z])/.test(t);
}

/** Tamaños imposibles que publican las tiendas ("1 ml", "0 g"): mejor no mostrarlos */
export const badSize = (q: string) => /^[0-4] (g|ml)$/.test(q);

/** Alimentos naturales o de un ingrediente (no llevan sellos). Solo mira el nombre. */
export function isNatural(name: string): boolean {
  const t = low(name);
  if (/sabor|saboriz|azucarad|con azucar|endulz|relleno|rellena|cubiert|frito|frita|apanad|marinad|adobad|ahumad|condimentad|en salsa|preparad|con queso|bbq|picante|enchilad|caramel|chocolat|miel|light|zero|0 ?%|oriental|cazuel|con pollo|instantane|capuchino/.test(t)) return false;
  if (/galleta|snack|chips|ponque|bebida|jugo|zumo|nectar|gaseosa|refresco|yogur|postre|gelatina|pan |tostada|tortilla|cereal|salsa|sopa|crema |mezcla|premezcla|combo|torta|papas |kumis|helado/.test(t)) return false;
  if (/(^|[^a-z])(queso|quesito|yogur|yogurt|kumis|arequipe)([^a-z]|$)|con sal([^a-z]|$)/.test(t)) return false;
  if (/pasaboca|pboca|margarita|sorpresa|gominola|salchich|jamon|mortadela|chorizo|tocineta|hamburguesa|nugget|inulina|blueberry|de pascua|huevos? (de )?(crema|caramelo|azucar)/.test(t)) return false;
  if (/hummus|untable|\bdip\b|guacamole|pate|paté/.test(t)) return false;
  if (/(^|[^a-z])agua([^a-z]|$)/.test(t) && /fruto|limon|manzana|maracuya|fresa|mora|uva|mandarina|naranja|lima|toronja|durazno|frambuesa|coco|aloe|ginger|aranc|tonica|panela|cereza|granada|clementina|melograno|narnj|limonata|sabor/.test(t)) return false;
  if (/chai|cereal|granola|aguapanela|enlatad|lata|en aceite|en agua|atun|sardina|arenque|rellen/.test(t)) return false;
  if (/(^|[^a-z])cafe([^a-z]|$)/.test(t) && /molido|tostado|grano/.test(t)) return true;
  // La palabra del alimento tiene que ir de primera ("Aceite de oliva…", no "Galletas de aceite…")
  const first = t.split(/[^a-z]+/).filter(Boolean).slice(0, 2).join(" ");
  return w(
    "arroz|lenteja|lentejas|frijol|frijoles|garbanzo|garbanzos|arveja|arvejas|huevo|huevos|harina|avena en|azucar|panela|sal|aceite|agua|leche entera|leche deslactosada|leche semidescremada|leche descremada|leche en|banano|bananos|manzana|manzanas|pera|uva|uvas|naranja|mandarina|limon|mango|papaya|pina|fresa|fresas|aguacate|tomate|tomates|cebolla|papa|zanahoria|lechuga|pollo entero|pechuga|muslos|carne molida|lomo|costilla|filete|tilapia|salmon|canela|pimienta|comino|oregano|laurel|aromatica|te verde|te negro|maiz pira|quinua|chia|linaza|hielo|clara|claras"
  ).test(first) || (/(^|[^a-z])leche([^a-z]|$)/.test(first) && /entera|deslactosada|semidescremada|descremada|en polvo|uht/.test(t));
}

/** Carnes, pescados, frutas y verduras frescas (sin procesar): no llevan sellos */
export function isFresh(name: string, cat: string): boolean {
  if (cat !== "Carnes, embutidos y pescado" && cat !== "Frutas y verduras") return false;
  const t = low(name);
  if (/salchich|jamon|mortadela|chorizo|tocineta|salami|salchichon|butifarra|morcilla|pepperoni|apanad|adobad|marinad|ahumad|bbq|en salsa|preparad|con salsa|frito|frita|deshidrat|almibar|snack|papas |sabor|enlatad|lata|en aceite|en agua|atun|sardina|arenque|nugget|hamburguesa|croqueta|empanad|pastelito|yogur|alpinito|mermelada|aceituna|encurtid|vinagre|pasaboca|crispeta|polvo/.test(t)) return false;
  // La primera palabra tiene que ser el alimento fresco
  const first = t.split(/[^a-z]+/).filter(Boolean)[0] ?? "";
  return w(
    "banano|bananos|manzana|manzanas|pera|peras|uva|uvas|naranja|naranjas|mandarina|limon|limones|mango|papaya|pina|sandia|melon|fresa|fresas|mora|moras|aguacate|tomate|tomates|cebolla|cebollas|papa|zanahoria|lechuga|brocoli|pepino|pimenton|ajo|cilantro|perejil|yuca|platano|arracacha|ahuyama|habichuela|repollo|espinaca|apio|champinon|champinones|guayaba|guanabana|maracuya|lulo|tomate de arbol|curuba|granadilla|kiwi|coco|alcachofa|berenjena|calabacin|remolacha|rabano|albahaca|hierbabuena|eneldo|name|chocolo|mazorca|arveja|frijol|pollo|pechuga|muslo|muslos|ala|alas|pernil|res|cerdo|carne|lomo|lomito|solomito|costilla|costillas|chuleta|asado|punta|sobrebarriga|filete|tilapia|mojarra|salmon|trucha|bagre|camaron|camarones|pavo|cordero|cañon|canon|muchacho|morrillo|pechugas|higado|corazon|molida|steak"
  ).test(first);
}

/** Sellos probables por tipo de producto (cuando no hay empaque ni tabla nutricional). Solo mira el nombre. */
export function estimateSeals(name: string): SealKey[] | null {
  const t = low(name);
  const has = (re: RegExp) => re.test(t);
  const zero = has(w("zero|cero|sin azucar|light|diet|0% azucar|sin calorias|sin azucares"));
  const sweet = (base: SealKey[]): SealKey[] => (zero ? ["edulcorantes"] : base);

  if (has(w("hidratante|gatorade|powerade|electrolit|electrolitos|suero oral|hidralyte|flashlyte|gatorlit"))) return null; // exentos
  if (has(w("chicle|chicles|goma de mascar|trident"))) return null; // muchos son sin azúcar
  if (has(w("mani|nueces|nuez|almendras|marañon|maranon|pistachos|frutos secos|semillas")) && !has(w("cubierto|cubiertos|chocolate|japones|confitado|caramelizado|enchilado"))) return null;

  if (has(w("agua|aguas")) && !has(w("saborizada|sabor|saborizadas|coco|tonica"))) return [];
  if (has(w("gaseosa|soda|refresco|jugo|nectar|te frio|te listo|limonada|malta|energizante|bebida|tampico|frutto|cold brew|agua saborizada|kombucha")) && !has(w("leche|lactea|almendra|almendras|soya|avena|coco|arroz|100%|natural 100|exprimido"))) return sweet(["azucares"]);
  if (has(w("helado|helados|paleta"))) return sweet(["azucares", "saturadas"]);
  if (has(w("leche chocolate|leche con chocolate|leche chocolatada|leche sabor|malteada"))) return sweet(["azucares"]);
  if (has(w("chocolatina|chocolatinas|chocolate|chocolates|bombon|bombones|trufas")) && !has(w("de mesa|cocoa|amargo|semiamargo|70|70%|80%|85%|porciento|bebida|cereal|leche en polvo|tostado|polvo"))) return sweet(["azucares", "saturadas"]);
  if (has(w("gomita|gomitas|caramelo|caramelos|chupeta|chupetas|masmelo|masmelos|golosina|golosinas|confite|confites|bocadillo|panelita|panelitas|cocada|cocadas|dulce de leche|turron"))) return sweet(["azucares"]);
  if (has(w("arequipe|leche condensada|mermelada|crema de avellanas|nucita|nutella|sirope|jarabe"))) return sweet(["azucares"]);
  if (has(w("galleta|galletas")) && has(w("saladas|salada|cracker|crackers|saltin|soda|ducales|club social|integral|integrales|tosh"))) return ["sodio", "saturadas"];
  if (has(w("galleta|galletas|wafer|wafers|ponque|ponques|brownie|brownies|torta|tortas|chocoramo|gansito|muffin|muffins|bizcocho|alfajor|alfajores|mantecada|roscon|cinnamon"))) return sweet(["azucares", "saturadas"]);
  if (has(w("papas|chips|platanitos|nachos|chicharron|chicharrin|todito|detodito|cheetos|doritos|tostacos|boliqueso|pasabocas|choclitos|tostitos|yupi|rosquitas|natuchips|margarita|super ricas|tocineta yupi|crispetas"))) return ["sodio", "saturadas"];
  if (has(w("salchicha|salchichas|jamon|mortadela|chorizo|chorizos|salchichon|tocineta|salami|butifarra|carnes frias|pepperoni|morcilla"))) return ["sodio", "saturadas"];
  if (has(w("cereal|cereales|granola|zucaritas|chocapic|froot loops|flips|choco krispis|barra de cereal|barras de cereal|barra energetica")) && !has(w("hojuelas de avena|avena en hojuelas|sin azucar"))) return sweet(["azucares"]);
  if (has(w("yogur|yogurt|yogures|kumis|bebida lactea|avena|leche saborizada|leche chocolatada|kefir|postre|pudin|gelatina")) && !has(w("natural|sin azucar|griego natural|hojuelas"))) return sweet(["azucares"]);
  if (has(w("salsa de tomate|ketchup|salsa bbq|salsa barbacoa|salsa rosada|salsa teriyaki|salsa agridulce"))) return ["azucares", "sodio"];
  if (has(w("mayonesa|salsa|salsas|caldo|caldos|caldo en cubos|sazonador|adobo|sopa|sopas|ramen|salsa de soya"))) return ["sodio"];
  if (has(w("mantequilla|margarina|esparcible|crema de leche"))) return ["saturadas"];
  if (has(w("queso|quesos|quesito")) && !has(w("crema|cottage|ricotta"))) return ["sodio", "saturadas"];
  return null;
}

/**
 * Datos que se contradicen: la tabla dice "sin sellos", pero ese tipo de producto casi siempre los lleva
 * (gaseosas, energizantes, pasabocas…). Open Food Facts es colaborativa y tiene fichas mal cargadas;
 * ante la duda no se dice "buena opción", se pide revisar el empaque.
 */
export function isDoubtful(name: string, seals: SealKey[]): boolean {
  return seals.length === 0 && (estimateSeals(name)?.length ?? 0) > 0;
}

const SEAL_KEYS: SealKey[] = ["azucares", "sodio", "saturadas", "trans", "edulcorantes"];

/** Sellos del empaque publicados por D1 ("Si"/"No") */
export function sealsFromD1(s?: Partial<Record<SealKey, string>>): SealKey[] | null {
  if (!s) return null;
  const yes = SEAL_KEYS.filter((k) => low(s[k] ?? "") === "si");
  // D1 deja todo en "No" por defecto en muchos productos que sí llevan sellos (Snickers, Froot Loops, mayonesa…):
  // solo se confía en el dato cuando marca al menos un "Si".
  return yes.length ? yes : null;
}

const ZERO = /(^|[^a-z])(zero|cero|light|clight|diet|sin azucar|sin azucares|0 ?% azucar|sin calorias)([^a-z]|$)/;

/** Clave de "tipo de producto": las dos primeras palabras significativas del nombre ("queso doble", "salsa de"→"salsa tomate") */
export function typeKey(name: string): { k1: string; k2: string } {
  const ws = low(name).split(/[^a-z]+/).filter((x) => x.length > 2 && !["con", "sin", "para", "del", "las", "los"].includes(x));
  return { k1: ws[0] ?? "", k2: ws.slice(0, 2).join(" ") };
}

type Stats = Map<string, Map<string, number>>;
const add = (m: Stats, k: string, seals: string) => {
  if (!k) return;
  const x = m.get(k) ?? new Map<string, number>();
  x.set(seals, (x.get(seals) ?? 0) + 1);
  m.set(k, x);
};

/**
 * Estimación con datos: sellos más frecuentes entre productos del mismo tipo que sí tienen tabla nutricional.
 * Devuelve null si no hay suficientes ejemplos (mín. 4) o ninguno domina (≥ 50 %).
 * `exclude` permite validar sin que el producto se cuente a sí mismo.
 */
export function makeLearner(items: { n: string; seals: SealKey[] }[]) {
  const by2: Stats = new Map();
  const by1: Stats = new Map();
  for (const it of items) {
    const { k1, k2 } = typeKey(it.n);
    const key = [...it.seals].sort().join(",");
    add(by2, k2, key);
    add(by1, k1, key);
  }
  const pick = (m: Stats, k: string, exclude?: string): SealKey[] | null => {
    const x = m.get(k);
    if (!x) return null;
    let total = 0;
    let best = "";
    let bestN = 0;
    for (const [key, n0] of x) {
      const n = key === exclude ? n0 - 1 : n0;
      total += n;
      if (n > bestN) [best, bestN] = [key, n];
    }
    if (total < 4 || bestN / total < 0.5) return null;
    return best ? (best.split(",") as SealKey[]) : [];
  };
  return (name: string, exclude?: SealKey[]): SealKey[] | null => {
    const { k1, k2 } = typeKey(name);
    const ex = exclude ? [...exclude].sort().join(",") : undefined;
    return pick(by2, k2, ex) ?? pick(by1, k1, ex);
  };
}

export interface StoreData {
  store: string;
  productos: RawProduct[];
}

/**
 * Une las tiendas por código de barras y decide los sellos.
 * offSeals: sellos calculados con Open Food Facts (por código), si existen.
 */
export function buildCatalog(stores: StoreData[], offSeals: Record<string, SealKey[]> = {}): CatalogItem[] {
  const byId = new Map<string, CatalogItem & { _d1?: SealKey[] | null; _cat: string }>();
  // D1 primero: sus nombres son limpios y trae sellos
  const order = [...stores].sort((a, b) => (a.store === "D1" ? -1 : b.store === "D1" ? 1 : 0));
  for (const { store, productos } of order) {
    for (const p of productos) {
      const id = String(p.e).replace(/\D/g, "");
      if (id.length < 8 || !isFood(p.n, p.cat)) continue;
      const cur = byId.get(id);
      if (cur) {
        if (!cur.st.includes(store)) cur.st.push(store);
        continue;
      }
      const { name, size } = cleanName(p.n);
      const c = appCategory(name, p.cat ?? "");
      byId.set(id, {
        id,
        n: name,
        b: titleCase(p.b ?? ""),
        q: badSize(size) ? "" : size,
        c,
        st: [store],
        s: [],
        src: null,
        ing: p.ing ? p.ing.slice(0, 400) : undefined,
        _d1: store === "D1" ? sealsFromD1(p.s) : null,
        _cat: p.cat ?? "",
      });
    }
  }
  // Productos con tabla real: base para estimar los parecidos
  const learn = makeLearner([...byId.values()].filter((it) => offSeals[it.id]).map((it) => ({ n: it.n, seals: offSeals[it.id] })));
  const out: CatalogItem[] = [];
  for (const it of byId.values()) {
    let seals: SealKey[] | null = null;
    let src: SealSource = null;
    if (it._d1) {
      seals = it._d1;
      src = "empaque";
    } else if (isNatural(it.n) || isFresh(it.n, it.c)) {
      // Alimentos sin procesar o de un ingrediente están exentos de sellos (Res. 810 de 2021), aunque la tabla
      // de Open Food Facts supere algún límite (ej. aceite de oliva, carne fresca)
      seals = [];
      src = "natural";
    } else if (offSeals[it.id]) {
      seals = offSeals[it.id];
      src = "analisis";
    } else {
      // Primero por productos parecidos con datos reales; si no hay suficientes, por reglas del tipo de producto
      let est = learn(it.n) ?? estimateSeals(it.n);
      // "Zero / light / sin azúcar": nunca exceso en azúcares estimado; casi siempre lleva edulcorante
      if (est && ZERO.test(low(it.n)) && est.includes("azucares")) est = [...new Set([...est.filter((k) => k !== "azucares"), "edulcorantes" as SealKey])];
      if (est) {
        seals = est;
        src = "estimado";
      }
    }
    // Tabla o estimación que contradice el tipo de producto: mejor "sin datos" que un "buena opción" falso
    const duda = (src === "analisis" || src === "estimado") && isDoubtful(it.n, seals ?? []);
    if (duda) src = null;
    const { _d1, _cat, ...rest } = it;
    void _d1;
    void _cat;
    out.push({ ...rest, s: seals ?? [], src, ...(duda ? { duda: 1 as const } : {}), ...(offSeals[it.id] ? { off: 1 as const } : {}) });
  }
  return out.sort((a, b) => a.c.localeCompare(b.c) || a.n.localeCompare(b.n));
}
