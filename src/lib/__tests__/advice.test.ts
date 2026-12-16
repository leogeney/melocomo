import { describe, it, expect } from "vitest";
import { analyze } from "../analyze";
import { ruleAdvice } from "../advice";

describe("ruleAdvice", () => {
  it("bebida azucarada: aconseja agua y calcula el azúcar por porción", () => {
    const p = { code: "1", product_name: "Gaseosa", quantity: "400 ml", serving_quantity: 400, categories_tags: ["en:sodas"],
      ingredients_text_es: "agua carbonatada, azúcar", nutriments: { "energy-kcal_100g": 42, sugars_100g: 10.6, sodium_100g: 0.01, "saturated-fat_100g": 0 } };
    const r = ruleAdvice(p, analyze(p));
    expect(r.source).toBe("reglas");
    expect(r.tips[0]).toContain("42,4 g de azúcar");
    expect(r.swap).toMatch(/Agua/);
  });
  it("producto sin sellos: consejo positivo y sin alternativa", () => {
    const p = { code: "2", product_name: "Arroz", categories_tags: ["en:rices"], nova_group: 1, ingredients_text_es: "arroz",
      nutriments: { "energy-kcal_100g": 360, sugars_100g: 0, sodium_100g: 0, "saturated-fat_100g": 0.2 } };
    const r = ruleAdvice(p, analyze(p));
    expect(r.tips.join(" ")).toContain("buena opción");
    expect(r.swap).toBeUndefined();
  });
});
