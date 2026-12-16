import { describe, it, expect } from "vitest";
import { rankHits, type Product } from "../off";

const kcal = { "energy-kcal_100g": 42, sugars_100g: 10 };
const img = "https://images.openfoodfacts.org/x.jpg";
const P = (code: string, name: string, brand: string, extra: Partial<Product> = {}): Product => ({
  code, product_name: name, brands: brand, image_front_small_url: img, nutriments: kcal, completeness: 0.7, ...extra,
});

describe("rankHits", () => {
  it("descarta fichas sin foto y con nombre que no es el producto", () => {
    const r = rankHits(
      [
        P("1", "Coca-Cola", "Coca-Cola"),
        P("2", "Coca Cola Zero", "Coca-Cola", { image_front_small_url: undefined }),
        P("3", "Huevo", "Coca-Cola", { completeness: 0.36 }),
      ],
      "coca cola"
    );
    expect(r.products.map((p) => p.code)).toEqual(["1"]);
  });
  it("las palabras que no son la marca deben estar en el nombre", () => {
    const r = rankHits([P("1", "Queso Mozarella Alpina", "Alpina"), P("2", "Kumis Alpina", "Alpina")], "kumis alpina");
    expect(r.products.map((p) => p.code)).toEqual(["2"]);
  });
  it("quita duplicados y separa los que no tienen tabla nutricional", () => {
    const r = rankHits(
      [P("1", "Chocoramo", "Ramo", { quantity: "65 g" }), P("2", "Chocoramo", "Ramo", { quantity: "65 g", completeness: 0.4 }), P("3", "Chocoramo Mini", "Ramo", { nutriments: {} })],
      "chocoramo"
    );
    expect(r.products.map((p) => p.code)).toEqual(["1"]);
    expect(r.incomplete.map((p) => p.code)).toEqual(["3"]);
  });
  it("prefiere fichas con más escaneos y completas", () => {
    const r = rankHits([P("1", "Pony Malta", "Bavaria", { completeness: 0.3 }), P("2", "Pony Malta", "Bavaria", { quantity: "1,5 L", unique_scans_n: 20, completeness: 0.9 })], "pony malta");
    expect(r.products[0].code).toBe("2");
  });
});

describe("rankHits: frescura y catálogo", () => {
  it("prefiere la ficha actualizada y la del catálogo de más vendidos", () => {
    const now = Date.now() / 1000;
    const r = rankHits(
      [
        P("1", "Pony Malta", "Bavaria", { quantity: "1 L", last_modified_t: now - 7 * 31557600 }),
        P("2", "Pony Malta", "Bavaria", { quantity: "1,5 L", last_modified_t: now - 0.5 * 31557600 }),
        P("3", "Pony Malta", "Bavaria", { quantity: "330 ml", last_modified_t: now - 7 * 31557600 }),
      ],
      "pony malta",
      new Set(["3"])
    );
    expect(r.products.map((p) => p.code)).toEqual(["3", "2", "1"]);
  });
});
