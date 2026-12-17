import type { CATEGORIES } from "./catalog";

/** Columnas del muro de la portada */
export const WALL = [
  ["7702189057624", "7702084137520", "7702090031928", "7702914596794", "7702103080585", "7702129025157"],
  ["7702535001752", "7702025103829", "7702189053794", "7705326018694", "7702001054718", "7702993053133"],
  ["7702193100491", "7590011151110", "7702090029864", "7702189045720", "7702007065565", "7702047005330"],
];

export const COVER: Record<(typeof CATEGORIES)[number], string> = {
  Bebidas: "7702535011799",
  "Lácteos y huevos": "7702001101474",
  "Snacks y paquetes": "7702189017604",
  "Galletas y ponqués": "7702914594462",
  "Dulces y chocolates": "7898024397861",
  Panadería: "7705326018694",
  "Desayuno y cereales": "7702024393887",
  Despensa: "7702084137520",
  "Salsas y condimentos": "7702097032751",
  "Carnes, embutidos y pescado": "7701101247266",
  "Frutas y verduras": "8000320010118",
  "Congelados y preparados": "7702402054409",
};

/** Cambios: [esto, por esto, posición de la cifra en la tabla, nombre de la cifra, unidad] */
export const SWAPS: [string, string, number, string, "g" | "mg"][] = [
  ["7702535011089", "7702535010341", 1, "azúcar", "g"],
  ["7702103080585", "7702193100491", 1, "azúcar", "g"],
  ["7702189017604", "7700304624997", 2, "sodio", "mg"],
  ["7702001101474", "7707799416175", 1, "azúcar", "g"],
];

export const DRINKS = ["7702535001752", "7702535012079", "7702535022511", "7702090029864", "7702609006508", "7702004013484"];

/** Todo lo que la portada muestra: se guarda aparte para que aparezca antes de que cargue el catálogo */
export const FEATURED = [...new Set([...WALL.flat(), ...Object.values(COVER), ...SWAPS.flatMap(([a, b]) => [a, b]), ...DRINKS])];
