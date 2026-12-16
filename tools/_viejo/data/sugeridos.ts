/**
 * Productos sugeridos para la portada.
 * Selección: los más vendidos de exito.com (orden "más vendidos" de su catálogo, 18/10/2026),
 * cruzados por código de barras con Open Food Facts; solo los que tienen foto y tabla nutricional.
 * Fotos: las de Open Food Facts (CC BY-SA) procesadas con tools/fotos_estudio.py (fondo quitado, sobre blanco).
 * Veredictos calculados con el motor de la app sobre la ficha completa de cada producto.
 */
import type { SealKey, Verdict } from "../lib/analyze";

export interface Suggested {
  code: string;
  name: string;
  brand: string;
  quantity: string;
  image: string;
  verdict: Verdict;
  seals: SealKey[];
  /** Puesto en "más vendidos" de su categoría en exito.com, si aparece */
  rank: number | null;
}

const s = (code: string, name: string, brand: string, quantity: string, verdict: Verdict, seals: SealKey[], rank: number | null): Suggested => ({
  code,
  name,
  brand,
  quantity,
  image: `/productos/${code}.webp`,
  verdict,
  seals,
  rank,
});

export const SUGERIDOS: { title: string; items: Suggested[] }[] = [
  {
    title: "Bebidas",
    items: [
      s("7702535011089", "Coca-Cola Original", "Coca-Cola", "400 ml", "evitar", ["azucares"], 80),
      s("7702535011799", "Coca-Cola Zero", "Coca-Cola", "1,5 L", "moderacion", ["edulcorantes"], 7),
      s("7702004013514", "Pony Malta", "Bavaria", "1,5 L", "moderacion", ["azucares"], 38),
      s("7702090031928", "Postobón Manzana", "Postobón", "400 ml", "evitar", ["azucares", "edulcorantes"], 41),
      s("7702609001886", "Kola Román Original", "Kola Román", "1,5 L", "evitar", ["azucares", "sodio", "edulcorantes"], 21),
      s("7702535010341", "Agua Brisa con gas", "Brisa", "600 ml", "bien", [], 10),
      s("7702535022078", "Del Valle Fresh Frutas Cítricas", "Del Valle", "2,5 L", "moderacion", ["azucares", "sodio"], 18),
      s("7702192422051", "Gatorade Frutas Tropicales", "Gatorade", "500 ml", "evitar", ["azucares", "sodio"], 1),
      s("7702535009994", "Powerade Mountain Blast", "Powerade", "500 ml", "moderacion", ["azucares", "sodio"], 5),
    ],
  },
  {
    title: "Paquetes y snacks",
    items: [
      s("7702189053770", "Papas Margarita de Pollo", "Margarita", "105 g", "moderacion", ["sodio", "saturadas"], 5),
      s("7702189053794", "Papas Margarita de Limón", "Margarita", "105 g", "moderacion", ["sodio", "saturadas"], 6),
      s("7702189051455", "Margarita Receta Clásica Alitas BBQ", "Margarita", "120 g", "moderacion", [], 18),
      s("7702189057624", "De Todito BBQ", "Frito Lay", "165 g", "evitar", ["sodio", "saturadas"], 12),
      s("7702189017604", "Cheetos Horneados", "Cheetos", "180 g", "moderacion", ["sodio", "saturadas"], 16),
      s("7702189045720", "Natuchips Plátano Verde", "Natuchips", "135 g", "bien", [], 55),
      s("7702007065565", "Maní La Especial con Sal", "La Especial", "180 g", "bien", [], 38),
      s("0038000184932", "Pringles Original", "Pringles", "124 g", "moderacion", [], 45),
    ],
  },
  {
    title: "Galletas, panes y ponqués",
    items: [
      s("7702914594462", "Ponqué Ramo Tradicional", "Ramo", "230 g", "evitar", ["azucares", "sodio", "saturadas", "trans"], 4),
      s("7702914596794", "Chocoramo x5", "Ramo", "325 g", "evitar", ["azucares", "saturadas"], 11),
      s("7590011151110", "Galletas Oreo Original x12", "Oreo", "432 g", "evitar", ["azucares", "sodio", "saturadas"], 6),
      s("7702025186440", "Wafers Noel Rellenas con Crema", "Noel", "432 g", "evitar", ["azucares", "saturadas"], 13),
      s("7702025103829", "Galletas Festival Limón x12", "Noel", "403 g", "evitar", ["azucares", "saturadas"], 15),
      s("7705326018694", "Tostadas Bimbo Mantequilla", "Bimbo", "300 g", "moderacion", ["azucares"], 12),
      s("7705326079343", "Tostadas Guadalupe Media Luna Integral", "Guadalupe", "280 g", "moderacion", ["sodio"], 9),
      s("7705326073891", "Pan Bimbo Vital Fruticereal", "Bimbo", "500 g", "moderacion", ["azucares"], 34),
      s("7702766098118", "Pan Santa Clara Pullman Extralargo", "Santa Clara", "550 g", "moderacion", ["sodio"], 36),
    ],
  },
  {
    title: "Dulces y chocolates",
    items: [
      s("7102007218303", "Chocolatina Jet", "Jet", "50 g", "evitar", ["azucares", "saturadas"], null),
      s("0040000514251", "Snickers", "Snickers", "52,7 g", "evitar", ["azucares", "saturadas"], 1),
      s("0040000514480", "M&M's Chocolate con Leche", "M&M's", "47,9 g", "evitar", ["azucares", "saturadas"], 2),
      s("7702001054718", "Arequipe Alpina", "Alpina", "220 g", "evitar", ["azucares", "saturadas"], 20),
      s("7702011021939", "Nucita", "Nucita", "84 g", "moderacion", ["azucares", "saturadas"], 18),
      s("7702024046554", "Leche Condensada La Lechera", "Nestlé", "420 g", "evitar", ["azucares"], 23),
      s("7898024397861", "Ferrero Rocher", "Ferrero", "50 g", "evitar", ["azucares", "saturadas"], 54),
      s("7702993031292", "Gomitas Trululu Aros", "Trululu", "90 g", "evitar", ["azucares", "edulcorantes"], null),
    ],
  },
  {
    title: "Lácteos y refrigerados",
    items: [
      s("7701101247266", "Salchicha Ranchera Premium x14", "Zenú", "480 g", "evitar", ["sodio", "saturadas"], 5),
      s("7701101261491", "Salchicha Zenú Perro Caliente x12", "Zenú", "480 g", "moderacion", ["saturadas"], 41),
      s("7702129025157", "Queso Crema Colanta", "Colanta", "400 g", "evitar", ["sodio", "saturadas", "trans"], 9),
      s("7701101358542", "Jamón Pietran Premium", "Pietran", "431 g", "moderacion", ["sodio"], 34),
      s("7702001121755", "Queso Mozzarella Alpina Tajado", "Alpina", "240 g", "evitar", ["sodio", "trans"], 38),
      s("7707365170623", "Yogur Griego Dejamu Natural", "Dejamu", "937 ml", "bien", [], 65),
      s("7702129010634", "Avena Colanta Canela x6", "Colanta", "1,2 L", "moderacion", ["azucares", "saturadas"], 63),
      s("7702001101474", "Yox Surtido x8", "Alpina", "800 g", "evitar", ["azucares", "saturadas"], 72),
    ],
  },
  {
    title: "Desayuno y despensa",
    items: [
      s("7702084137520", "Harina P.A.N. Maíz Blanco", "P.A.N.", "1 kg", "bien", [], 21),
      s("7705525010123", "Harina Arepasan Maíz Blanco", "Arepasan", "1 kg", "bien", [], 4),
      s("7702020212052", "Harina Doñarepa Maíz Blanco", "Doñarepa", "1 kg", "bien", [], 61),
      s("7702020117012", "Spaghetti La Muñeca", "La Muñeca", "1 kg", "bien", [], 17),
      s("7702024393887", "Cereal Chocapic", "Nestlé", "380 g", "moderacion", ["azucares"], 5),
      s("7702103668349", "Corn Flakes Kellogg's", "Kellogg's", "700 g", "evitar", ["azucares", "sodio"], 15),
      s("7702007043808", "Granola Tosh Crunchy Chocolate", "Tosh", "500 g", "evitar", ["azucares", "saturadas"], 6),
      s("7702103080585", "Froot Loops", "Kellogg's", "450 g", "moderacion", ["azucares"], 31),
      s("7702807414112", "Cereal Flips Chocolate", "Flips", "400 g", "moderacion", ["azucares", "saturadas"], 3),
    ],
  },
];

const STUDIO = new Set(SUGERIDOS.flatMap((g) => g.items.map((i) => i.code)));
/** Foto de estudio local si el producto está en el catálogo revisado. */
export const studioImage = (code: string): string | undefined => (STUDIO.has(code) ? `/productos/${code}.webp` : undefined);
