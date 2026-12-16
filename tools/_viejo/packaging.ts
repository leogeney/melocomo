/**
 * Tipo de empaque a partir del nombre y la categoría del producto.
 * Se usa para dibujar un envase genérico (sin marcas ni fotos) para cada producto.
 */
export type PackType =
  | "botella"
  | "lata"
  | "caja-liquido"
  | "bolsa-snack"
  | "bolsa-grano"
  | "caja"
  | "galletas"
  | "barra"
  | "vaso"
  | "tarro"
  | "frasco"
  | "pan"
  | "bandeja"
  | "huevos"
  | "sobre"
  | "agua"
  | "bolsa-leche"
  | "embutido"
  | "fresco";

const plain = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Reglas en orden: la primera que coincide gana. Primero el nombre (más específico), luego la categoría. */
const RULES: [PackType, RegExp][] = [
  ["huevos", /\bhuevos?\b/],
  ["agua", /^agua\b|\bagua (con|sin) gas|agua mineral|agua potable/],
  ["bolsa-leche", /^(leche|kumis)\b.*\bbolsa\b|\bbolsa\b.*\b(leche|kumis)\b|^leche (entera|semidescremada|deslactosada|descremada)\b(?!.*(caja|uht|polvo|botella))/],
  ["embutido", /salchicha|salchichon|chorizo|mortadela|butifarra|longaniza/],
  ["lata", /\blata\b|energizante|red bull|monster|\batun\b|sardina|enlatad|maiz tierno|arveja.*lata|salchicha.*lata|vive ?100/],
  ["caja-liquido", /\b(caja|tetra|tetrapak|uht)\b.*\b(leche|jugo|nectar|bebida|avena|crema)\b|\b(leche|jugo|nectar|bebida de almendra|bebida de avena|bebida vegetal)\b.*\b(caja|uht|bolsa)\b|\bkumis\b.*bolsa/],
  ["botella", /gaseosa|\bsoda\b|\bagua\b|\bmalta\b|hidratante|gatorade|powerade|\bte\b|\bjugo\b|refresco|nectar|limonada|bebida|\bpet\b|aceite|vinagre|kumis|yogur.*(litro|1000|botella)|leche.*botella|salsa.*(botella|bbq)/],
  ["barra", /chocolatina|\bbarra\b|barrita|wafer|snickers|\bjet\b|jumbo|bon ?o ?bon|turron|bocadillo/],
  ["galletas", /galleta|ducales|saltin|oreo|festival|wafers|tosh.*(cremad|galleta)|club social|crackers?/],
  ["bolsa-snack", /papas?\b|pasaboca|snack|chips|natuchips|platanitos|todito|cheetos|doritos|choclitos|boliqueso|mani\b|nachos|tostacos|chicharron|rosquitas|crispetas|gomitas|trululu|caramelos|chicles|dulces/],
  ["caja", /cereal|corn flakes|zucaritas|chocapic|froot|flips|granola|\bcaja\b|ponque|chocoramo|gansito|brownie|\bte\b.*(caja|sobres)|gelatina|pudin|avena en hojuelas/],
  ["pan", /\bpan\b|tajado|tostadas|mogolla|\barepa|tortillas?|calados/],
  ["vaso", /yogur|yox|alpinito|kumis|avena(?!.*hojuela)|arequipe.*vaso|queso crema|cremosino|kumis|quesito|postre|griego|dejamu|bon yurt/],
  ["frasco", /salsa|mayonesa|mostaza|mermelada|miel|cafe|nescafe|milo|chocolisto|nucita|nutella|crema de mani|encurtid|aceitunas|compota|vinagreta/],
  ["tarro", /arequipe|leche condensada|lechera|leche en polvo|mantequilla|margarina|esparcible|helado|crema de leche|dulce de leche/],
  ["bandeja", /jamon|salchichon|salchicha|mortadela|tocineta|chorizo|queso|mozzarella|mozarella|pechuga|carne|pollo|cerdo|pescado|filete/],
  ["bolsa-grano", /arroz|azucar|panela|\bsal\b|harina|lenteja|frijol|garbanzo|arveja|maiz|pasta|spaghetti|espagueti|fideos|macarron|penne|fettuccine|avena|cafe molido|leche\b/],
  ["sobre", /sobre|doy ?pack|condimento|caldo|sazon|cubo|refresco en polvo|gelatina en polvo|levadura/],
];

export function packType(name: string, category = ""): PackType {
  const n = plain(name);
  if (/frutas y verduras|fruta|verdura|hortaliza|aromatica fresca/.test(plain(category)) && !/pulpa|congelad|enlatad|jugo/.test(n)) return "fresco";
  for (const [t, re] of RULES) if (re.test(n)) return t;
  const c = plain(category);
  if (/bebida|gaseosa|agua|jugo|hidrat/.test(c)) return "botella";
  if (/snack|pasaboca|dulce|confit/.test(c)) return "bolsa-snack";
  if (/galle/.test(c)) return "galletas";
  if (/lacteo|refriger|yogur/.test(c)) return "vaso";
  if (/panad|pan\b/.test(c)) return "pan";
  if (/charcut|carnes frias|embutid/.test(c)) return "bandeja";
  if (/cereal|desayuno/.test(c)) return "caja";
  if (/grano|harina|pasta|arroz/.test(c)) return "bolsa-grano";
  return "caja";
}

/** Grupo de color según la categoría (no según la marca). */
export type Tone = "bebida" | "snack" | "dulce" | "lacteo" | "panaderia" | "despensa" | "carnes" | "saludable";

export function tone(category: string, name = ""): Tone {
  const c = plain(category + " " + name);
  const n = plain(name);
  if (/^(agua|bebida de almendra|bebida de avena)|sin azucar|\bzero\b|integral|saludable|griego natural/.test(n) && !/atun|sardina|enlatad/.test(n)) return "saludable";
  if (/atun|sardina|enlatad|conserva|salchicha/.test(n)) return /salchicha/.test(n) ? "carnes" : "despensa";
  if (/bebida|gaseosa|jugo|agua|hidrat|energiz|refresco/.test(c)) return "bebida";
  if (/snack|pasaboca|papas|chips/.test(c)) return "snack";
  if (/dulce|chocolat|confit|golosina|galleta|ponque/.test(c)) return "dulce";
  if (/lacteo|leche|yogur|queso|huevo|refriger/.test(c)) return "lacteo";
  if (/panad|pan\b|tostad|arepa/.test(c)) return "panaderia";
  if (/carne|charcut|embutid|jamon|salchich/.test(c)) return "carnes";
  return "despensa";
}
