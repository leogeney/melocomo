import { describe, it, expect } from "vitest";
import { appCategory, buildCatalog, cleanName, estimateSeals, isNatural, sealsFromD1 } from "../catalogBuild";
import { searchCatalog, verdictFromSeals } from "../catalog";

describe("cleanName", () => {
  it("Éxito: saca la presentación y arregla mayúsculas", () => {
    expect(cleanName("Gaseosa COCA COLA original (1500  ml)")).toEqual({ name: "Gaseosa Coca Cola Original", size: "1,5 L" });
    expect(cleanName("Papas MARGARITA de pollo (105  gr)")).toEqual({ name: "Papas Margarita de Pollo", size: "105 g" });
  });
  it("Olímpica y D1", () => {
    expect(cleanName("GASEOSA COCA-COLA ORIGINAL 1.5L")).toEqual({ name: "Gaseosa Coca-cola Original", size: "1,5 L" });
    expect(cleanName("Mani Salado Nuthos 200 Grs")).toEqual({ name: "Mani Salado Nuthos", size: "200 g" });
    expect(cleanName("Arroz ROA blanco fortiplus (5000  gr)").size).toBe("5 kg");
  });
});

describe("appCategory", () => {
  it("clasifica por nombre y categoría de la tienda", () => {
    expect(appCategory("Gaseosa Coca Cola", "Gaseosas y sodas")).toBe("Bebidas");
    expect(appCategory("Kumis Alpina", "")).toBe("Lácteos y huevos");
    expect(appCategory("Papas Margarita de Pollo", "Pasabocas y snacks")).toBe("Snacks y paquetes");
    expect(appCategory("Salchicha Ranchera", "Charcutería")).toBe("Carnes, embutidos y pescado");
    expect(appCategory("Galletas Festival", "Despensa > Galletas")).toBe("Galletas y ponqués");
  });
});

describe("sellos", () => {
  it("D1: Si/No a lista de sellos", () => {
    expect(sealsFromD1({ azucares: "No", sodio: "Si", saturadas: "Si", trans: "No", edulcorantes: "No" })).toEqual(["sodio", "saturadas"]);
    expect(sealsFromD1(undefined)).toBeNull();
    // todo en "No" no es confiable en D1
    expect(sealsFromD1({ azucares: "No", sodio: "No", saturadas: "No", trans: "No", edulcorantes: "No" })).toBeNull();
  });
  it("estimados por tipo", () => {
    expect(estimateSeals("Gaseosa Postobón Manzana")).toEqual(["azucares"]);
    expect(estimateSeals("Gaseosa Coca Cola Zero")).toEqual(["edulcorantes"]);
    expect(estimateSeals("Papas Margarita Limón")).toEqual(["sodio", "saturadas"]);
    expect(estimateSeals("Gatorade Mandarina")).toBeNull();
    expect(estimateSeals("Agua Cristal sin gas")).toEqual([]);
  });
  it("naturales", () => {
    expect(isNatural("Arroz Diana Blanco")).toBe(true);
    expect(isNatural("Huevos AA Kikes")).toBe(true);
    expect(isNatural("Galletas de Avena")).toBe(false);
  });
  it("veredicto", () => {
    expect(verdictFromSeals([], "empaque")).toBe("bien");
    expect(verdictFromSeals(["edulcorantes"], "empaque")).toBe("moderacion");
    expect(verdictFromSeals(["sodio", "saturadas"], "estimado")).toBe("evitar");
    expect(verdictFromSeals([], null)).toBe("sin-datos");
  });
});

describe("buildCatalog", () => {
  const cat = buildCatalog(
    [
      { store: "Éxito", productos: [{ e: "7702535024423", n: "Gaseosa COCA COLA original (1500  ml)", b: "COCA COLA", cat: "Gaseosas y sodas" }, { e: "111", n: "corto" }] },
      { store: "Olímpica", productos: [{ e: "7702535024423", n: "GASEOSA COCA-COLA ORIGINAL 1.5L", b: "Coca-Cola" }] },
      { store: "D1", productos: [{ e: "7700304398812", n: "Mani Salado Nuthos 200 Grs", b: "NUTHOS", cat: "Despensa > Snacks", s: { azucares: "No", sodio: "No", saturadas: "No", trans: "No", edulcorantes: "No" } }] },
    ],
    {}
  );
  it("une tiendas por código y descarta códigos inválidos", () => {
    expect(cat).toHaveLength(2);
    const coca = cat.find((x) => x.id === "7702535024423")!;
    expect(coca.st.sort()).toEqual(["Olímpica", "Éxito"].sort());
    expect(coca.src).toBe("estimado");
    expect(coca.s).toEqual(["azucares"]);
  });
  it("D1 con todo en No no cuenta como sellos del empaque", () => {
    const mani = cat.find((x) => x.id === "7700304398812")!;
    expect(mani.src).not.toBe("empaque");
  });
  it("buscador local", () => {
    expect(searchCatalog(cat, "coca").map((x) => x.id)).toEqual(["7702535024423"]);
    expect(searchCatalog(cat, "mani nuthos").map((x) => x.id)).toEqual(["7700304398812"]);
  });
});

describe("isFood", () => {
  it("descarta aseo y licores", async () => {
    const { isFood } = await import("../catalogBuild");
    expect(isFood("Detergente Fab Líquido", "Marcas Propias")).toBe(false);
    expect(isFood("Cerveza Águila Lata", "Bebidas")).toBe(false);
    expect(isFood("Gaseosa Postobón Manzana", "Bebidas")).toBe(true);
    expect(isFood("Toalla de cocina Familia", "")).toBe(false);
  });
});

describe("casos reales de la muestra (regresión)", () => {
  it("categorías con límite de palabra y nombre primero", () => {
    expect(appCategory("Galletas Dracula Cubierta Chocolate Relleno Fresa", "Bebidas")).toBe("Galletas y ponqués");
    expect(appCategory("Torta Olimpica Tres Leches Sensación Mora", "Charcutería")).toBe("Galletas y ponqués");
    expect(appCategory("Chicles Trident Botella", "Pasabocas y Helados")).toBe("Dulces y chocolates");
    expect(appCategory("Aceite Girasol de Oro", "Despensa > Aceites")).toBe("Despensa");
    expect(appCategory("Coliflor", "Frutas y verduras")).toBe("Frutas y verduras");
    expect(appCategory("Jugo Hit Naranja Piña", "")).toBe("Bebidas");
    expect(appCategory("Yogurt Alpina Fresa", "")).toBe("Lácteos y huevos");
    expect(appCategory("Chocolate de Mesa Corona", "")).toBe("Desayuno y cereales");
    expect(appCategory("Papa Pastusa Frescampo", "")).toBe("Frutas y verduras");
  });
  it("estimados conservadores", () => {
    expect(estimateSeals("Canela Molida Mccormick")).toBeNull();
    expect(estimateSeals("Caramelos Halls Yerbabuena")).toEqual(["azucares"]);
    expect(estimateSeals("Nuez del Brasil Dona Betty")).toBeNull();
    expect(estimateSeals("Helado Colombina Rollo Frutos del Bosque")).toEqual(["azucares", "saturadas"]);
    expect(estimateSeals("Chicles Trident Yerbabuena")).toBeNull();
  });
  it("naturales", () => {
    expect(isNatural("Leche el Rodeo en Polvo Azucarada")).toBe(false);
    expect(isNatural("Canela Molida")).toBe(true);
    expect(isNatural("Papa Frescampo")).toBe(true);
  });
  it("limpieza de nombres de Olímpica", () => {
    expect(cleanName("Of 2 Leche Cond Light La Lechera 300g").name).toBe("Leche Condensada Light la Lechera");
    expect(cleanName("Qso Argovia Cuña 150g").name).toBe("Queso Argovia Cuña");
    expect(cleanName("Refresco Hit Frutas Tropicales PET x6").name).toBe("Refresco Hit Frutas Tropicales PET");
  });
  it("isFood no confunde coliflor con flores", async () => {
    const { isFood } = await import("../catalogBuild");
    expect(isFood("Coliflor")).toBe(true);
    expect(isFood("Pompon Flores x7")).toBe(false);
    expect(isFood("Pañitos Húmedos Pequeñín")).toBe(false);
  });
});

describe("naturales y frescos (regresión 2)", () => {
  it("no marca como natural lo procesado", async () => {
    const { isNatural, isFresh, appCategory } = await import("../catalogBuild");
    expect(isNatural("Gaseosa Hipinto Piña")).toBe(false);
    expect(isNatural("Costilla de Cerdo Adobada Kg")).toBe(false);
    expect(isNatural("Arroz Oriental Cazuelitas")).toBe(false);
    expect(isNatural("Tortillas Bimbo 0% Azúcar")).toBe(false);
    expect(isNatural("Café Almendra Selecta Molido")).toBe(true);
    expect(isFresh("Lomito de Cerdo O Solomito de Cerdo Fresco", "Carnes, embutidos y pescado")).toBe(true);
    expect(isFresh("Espinaca Baby Kosher Bandeja", "Frutas y verduras")).toBe(true);
    expect(isFresh("Salchicha Ranchera", "Carnes, embutidos y pescado")).toBe(false);
    expect(appCategory("Bebida de Almendras Taeq sin Azúcares", "")).toBe("Bebidas");
    expect(appCategory("Kumis Entero Dulce Bolsa Celema", "")).toBe("Lácteos y huevos");
    expect(estimateSeals("Hielo en Cubos Bolsa Fiesta")).toBeNull();
    expect(estimateSeals("Chocolate Lindt")).toEqual(["azucares", "saturadas"]);
  });
});

describe("primera palabra (regresión 3)", () => {
  it("clasifica por la primera palabra", async () => {
    const { appCategory, isNatural, isFood } = await import("../catalogBuild");
    expect(appCategory("Leche Chocolate Alpina", "")).toBe("Lácteos y huevos");
    expect(appCategory("Condimento Comarrico Nuez Moscada Entera", "")).toBe("Salsas y condimentos");
    expect(appCategory("Arepas de Queso Delicias del Maiz", "")).toBe("Panadería");
    expect(appCategory("Pasta Gallo Helices", "Despensa > Pastas y galletas")).toBe("Despensa");
    expect(isNatural("Leche Colanta UHT Entera")).toBe(true);
    expect(isNatural("Agua con Gas Inaam Frutos Rojos")).toBe(false);
    expect(isNatural("Hummus Tomates Secos Gypsy")).toBe(false);
    expect(isFood("Combo Resaltadores Pastel Pelikan + Twix")).toBe(false);
    expect(estimateSeals("Leche Chocolate Alpina")).toEqual(["azucares"]);
    expect(isNatural("Queso Pera del Vecchio")).toBe(false);
    expect(isNatural("Almendras Manitoba con Sal")).toBe(false);
  });
});

describe("makeLearner", () => {
  it("estima con los sellos más frecuentes de productos parecidos", async () => {
    const { makeLearner } = await import("../catalogBuild");
    const learn = makeLearner([
      { n: "Queso Doble Crema Colanta", seals: ["sodio", "saturadas"] },
      { n: "Queso Doble Crema Alpina", seals: ["sodio", "saturadas"] },
      { n: "Queso Doble Crema Alqueria", seals: ["sodio", "saturadas"] },
      { n: "Queso Doble Crema Sabana", seals: ["saturadas"] },
      { n: "Queso Doble Crema Kasdaly", seals: ["sodio", "saturadas"] },
    ]);
    expect(learn("Queso Doble Crema Frescampo")).toEqual(["saturadas", "sodio"]);
    expect(learn("Salsa de Tomate Fruco")).toBeNull(); // sin ejemplos
    // sin contarse a sí mismo baja a 4 ejemplos: 3 de 4 siguen dominando
    expect(learn("Queso Doble Crema Colanta", ["sodio", "saturadas"])).toEqual(["saturadas", "sodio"]);
  });
});

describe("zero nunca con exceso en azúcares estimado", () => {
  it("corrige lo aprendido de la versión normal", async () => {
    const { buildCatalog } = await import("../catalogBuild");
    const prods = [1, 2, 3, 4, 5].map((i) => ({ e: `770253500000${i}`, n: `Gaseosa Coca Cola Original ${i}`, cat: "Gaseosas" }));
    const off = Object.fromEntries(prods.map((p) => [p.e, ["azucares"] as ("azucares")[]]));
    const cat = buildCatalog([{ store: "Éxito", productos: [...prods, { e: "7702535999999", n: "Gaseosa Coca Cola Zero Lata", cat: "Gaseosas" }] }], off);
    const zero = cat.find((x) => x.id === "7702535999999")!;
    expect(zero.s).toEqual(["edulcorantes"]);
  });
});

describe("multiempaques", () => {
  it("muestra unidades y total", () => {
    expect(cleanName("Gaseosa Coca Cola Zero Lata x18und (4230  ml)").size).toBe("18 und · 4,23 L");
    expect(cleanName("Huevos AA KIKES x30und").size).toBe("30 und");
  });
});
