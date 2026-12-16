/** Tipo de empaque ilustrado según el nombre y la categoría del producto. */
export type PackType =
  | "botella"
  | "lata"
  | "caja-bebida"
  | "bolsa-leche"
  | "bolsa-snack"
  | "caja"
  | "barra"
  | "galletas"
  | "frasco"
  | "vaso"
  | "pan"
  | "huevos"
  | "bandeja"
  | "paquete-granos"
  | "fruta"
  | "botella-aceite"
  | "sobre";

/** Tipo de empaque a partir del nombre y la categoría del producto. */
export function packFor(name: string, category = ""): PackType {
  const t = `${name} ${category}`.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const has = (re: RegExp) => re.test(t);
  if (has(/\blata\b|energizante|red bull|monster|speed max|vive ?100/)) return "lata";
  if (has(/aceite|vinagre/)) return "botella-aceite";
  if (has(/huevo/)) return "huevos";
  if (has(/gaseosa|soda|agua\b|agua |malta|hidratante|gatorade|powerade|\bte\b|limonada|kola|bebida|refresco/) && !has(/caja|tetra|polvo/)) return "botella";
  if (has(/jugo|nectar|caja|tetra|avena liquida|bebida lactea/) && has(/jugo|nectar|leche|avena|bebida|kumis|almendra/)) return "caja-bebida";
  if (has(/leche|kumis|bolsa/) && has(/leche|kumis/)) return "bolsa-leche";
  if (has(/yogur|yogurt|griego|arequipe|queso crema|crema de leche|quesito|postre|gelatina|kumis vaso|vaso/)) return "vaso";
  if (has(/salsa|mayonesa|mermelada|miel|frasco|nucita|nutella|crema de mani|pasta de mani|atun|sardina|enlatad|conserva/)) return "frasco";
  if (has(/chocolatina|barra|jet\b|jumbo|snickers|wafer|chocolate con leche|bocadillo/)) return "barra";
  if (has(/galleta|oreo|ducales|saltin|festival|tosh|wafer/)) return "galletas";
  if (has(/pan |pan$|tajado|tostada|mogolla|ponque|ponqué|brownie|chocoramo|torta|arepa/)) return "pan";
  if (has(/papa|pasabocas|snack|chips|platanito|mani|nachos|cheetos|doritos|detodito|todo rico|rosquita|crispeta|gomita|dulce|caramelo|chicle|trululu/)) return "bolsa-snack";
  if (has(/cereal|granola|corn flakes|hojuelas|caja|te en bolsa/)) return "caja";
  if (has(/arroz|lenteja|frijol|garbanzo|azucar|panela|sal\b|harina|pasta|spaghetti|espagueti|macarron|maiz|cafe/)) return "paquete-granos";
  if (has(/pollo|carne|res|cerdo|pescado|salchicha|jamon|chorizo|mortadela|tocineta|queso|salchichon|hamburguesa|congelad/)) return "bandeja";
  if (has(/fruta|verdura|banano|manzana|tomate|cebolla|papa criolla|aguacate|limon/)) return "fruta";
  if (has(/sobre|caldo|cubo|gelatina en polvo|refresco en polvo|sazon/)) return "sobre";
  return "caja";
}

