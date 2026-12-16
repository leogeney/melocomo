import { describe, it, expect } from "vitest";
import { analyze } from "../analyze";

describe("analyze", () => {
  it("ponqué tipo snack: azúcar + saturadas + ultraprocesado → evitar", () => {
    const a = analyze({ code: "1", product_name: "Ponqué cubierto", nova_group: 4, nutriscore_grade: "e",
      ingredients_text_es: "Harina de trigo, azúcar, cobertura sabor a chocolate (azúcar, grasa vegetal de palma), huevo, sal",
      serving_quantity: 65,
      nutriments: { "energy-kcal_100g": 420, sugars_100g: 32, sodium_100g: 0.25, "saturated-fat_100g": 9, "trans-fat_100g": 0 } });
    expect(a.seals.map(s => s.key).sort()).toEqual(["azucares", "saturadas"]);
    expect(a.verdict).toBe("evitar");
  });
  it("gaseosa light: edulcorante, sin energía, poco sodio", () => {
    const a = analyze({ code: "2", quantity: "400 ml", categories_tags: ["en:beverages"],
      ingredients_text_es: "Agua carbonatada, ácido cítrico, sucralosa, acesulfame de potasio, benzoato de sodio",
      nutriments: { "energy-kcal_100g": 0, sugars_100g: 0, sodium_100g: 0.012, "saturated-fat_100g": 0 } });
    expect(a.isLiquid).toBe(true);
    expect(a.seals.map(s => s.key)).toEqual(["edulcorantes"]);
    expect(a.verdict).toBe("moderacion");
  });
  it("leche entera sin azúcar añadido: no lleva sello de azúcar", () => {
    const a = analyze({ code: "3", quantity: "1 l", categories_tags: ["en:milks"], nova_group: 1, nutriscore_grade: "b",
      ingredients_text_es: "Leche entera de vaca",
      nutriments: { "energy-kcal_100g": 62, sugars_100g: 4.7, sodium_100g: 0.044, "saturated-fat_100g": 2 } });
    expect(a.seals.some(s => s.key === "azucares")).toBe(false);
  });
  it("papas fritas: sodio (300 mg/100 g) + saturadas", () => {
    const a = analyze({ code: "4", nova_group: 4, ingredients_text_es: "Papa, aceite de palma, sal, saborizantes",
      nutriments: { "energy-kcal_100g": 540, sugars_100g: 1, sodium_100g: 0.6, "saturated-fat_100g": 14 } });
    expect(a.seals.map(s => s.key).sort()).toEqual(["saturadas", "sodio"]);
  });
  it("salsa no confunde 'sal'", () => {
    const a = analyze({ code: "5", ingredients_text_es: "Tomate, salsa de soya", nutriments: { "energy-kcal_100g": 100, sodium_100g: 0.2, sugars_100g: 0, "saturated-fat_100g": 0 } });
    // sodio 200 mg < 300 y 2 mg/kcal ≥1 → supera por mg/kcal, pero ingrediente añadido no detectado como "sal"
    expect(a.findings.find(f => f.key === "sodio")).toBeTruthy();
  });
  it("sin tabla → sin-datos", () => {
    expect(analyze({ code: "6" }).verdict).toBe("sin-datos");
  });
});

describe("datos imposibles", () => {
  it("ignora sodio mayor al de la sal pura y lo marca", () => {
    const a = analyze({ code: "7", ingredients_text_es: "harina, azúcar, sal",
      nutriments: { "energy-kcal_100g": 300, sugars_100g: 23, sodium_100g: 100, "saturated-fat_100g": 14 } });
    expect(a.suspicious).toEqual(["sodio"]);
    expect(a.seals.some((s) => s.key === "sodio")).toBe(false);
  });
});

describe("casos reales de Open Food Facts", () => {
  it("ingredientes en inglés: detecta el azúcar añadido (Colombiana)", () => {
    const a = analyze({ code: "8", categories_tags: ["en:sodas"], quantity: "1.5 L",
      ingredients_text: "Carbonated water, sugar, citric acid, sodium benzoate",
      nutriments: { "energy-kcal_100g": 45, sugars_100g: 11, sodium_100g: 0.01, "saturated-fat_100g": 0 } });
    expect(a.seals.map((s) => s.key)).toContain("azucares");
  });
  it("leche entera sin ingredientes: no estima sellos (grasa y azúcar son propios)", () => {
    const a = analyze({ code: "9", categories_tags: ["en:dairies", "en:milks", "en:whole-milks"], quantity: "1100 ml",
      nutriments: { "energy-kcal_100g": 60, sugars_100g: 4.8, sodium_100g: 0.065, "saturated-fat_100g": 2 } });
    expect(a.seals).toEqual([]);
  });
  it("'Cero' sin ingredientes: estima edulcorante", () => {
    const a = analyze({ code: "10", product_name: "Coca-Cola Cero", quantity: "600 ml",
      nutriments: { "energy-kcal_100g": 0, sugars_100g: 0, sodium_100g: 0.01, "saturated-fat_100g": 0 } });
    expect(a.seals).toEqual([{ key: "edulcorantes", text: "CONTIENE EDULCORANTE", estimated: true }]);
  });
  it("Gatorade: avisa que está exento del etiquetado frontal", () => {
    expect(analyze({ code: "11", product_name: "Gatorade Frutos Tropicales" }).exempt).toBeTruthy();
  });
});

describe("veredicto", () => {
  it("con sello nunca es 'bien' aunque el Nutri-Score sea A", () => {
    const a = analyze({ code: "12", nutriscore_grade: "a", ingredients_text_es: "harina integral, azúcar, frutas",
      nutriments: { "energy-kcal_100g": 250, sugars_100g: 8, sodium_100g: 0.2, "saturated-fat_100g": 0.5 } });
    expect(a.seals.map((s) => s.key)).toEqual(["azucares"]);
    expect(a.verdict).toBe("moderacion");
  });
});

describe("textos", () => {
  it("nunca dice más del 100 % de calorías del azúcar", () => {
    const a = analyze({ code: "13", ingredients_text_es: "agua, azúcar", quantity: "400 ml",
      nutriments: { "energy-kcal_100g": 29, sugars_100g: 7.5, sodium_100g: 0.01, "saturated-fat_100g": 0 } });
    const f = a.findings.find((x) => x.key === "azucares")!;
    expect(f.detail).toContain("Prácticamente todas");
    expect(f.detail).not.toMatch(/1\d\d %/);
  });
});

describe("sellos oficiales del empaque", () => {
  it("mandan sobre los calculados", () => {
    const a = analyze({ code: "20", product_name: "Salsa de tomate", ingredients_text_es: "tomate, azúcar, sal",
      official_seals: { azucares: true, sodio: true, saturadas: false, trans: false, edulcorantes: false },
      nutriments: { "energy-kcal_100g": 100, sugars_100g: 20, sodium_100g: 0.9, "saturated-fat_100g": 3 } });
    expect(a.seals.map((s) => s.key)).toEqual(["azucares", "sodio"]);
    expect(a.seals.every((s) => s.official)).toBe(true);
  });
  it("sin tabla nutricional, los sellos oficiales bastan para decidir", () => {
    const a = analyze({ code: "21", product_name: "Galletas", official_seals: { azucares: true, saturadas: true, sodio: false, trans: false, edulcorantes: false } });
    expect(a.verdict).not.toBe("sin-datos");
    expect(a.seals.length).toBe(2);
  });
  it("producto sin ningún sello oficial y sin tabla: buena opción por el empaque", () => {
    const a = analyze({ code: "22", product_name: "Arroz", official_seals: { azucares: false, sodio: false, saturadas: false, trans: false, edulcorantes: false } });
    expect(a.seals).toEqual([]);
    expect(a.verdict).toBe("bien");
  });
});
