import { describe, expect, it } from "vitest";
import { isInternalCode } from "../catalog";
import { isOtherSize, photoUrl } from "../photo";
import { packSize, teaspoons } from "../sugar";

describe("fotos", () => {
  it("arma la dirección con el código de barras", () => {
    expect(photoUrl({ id: "7702535099999", f: "es.21" }, 400)).toBe("https://images.openfoodfacts.org/images/products/770/253/509/9999/front_es.21.400.jpg");
    expect(photoUrl({ id: "77035684", f: "es.3" })).toBe("https://images.openfoodfacts.org/images/products/77035684/front_es.3.200.jpg");
  });
  it("usa el código de la otra presentación cuando la foto es prestada", () => {
    const item = { id: "1", f: "7702535099999/es.21" };
    expect(photoUrl(item)).toContain("/770/253/509/9999/front_es.21.200.jpg");
    expect(isOtherSize(item)).toBe(true);
  });
  it("sin foto devuelve null", () => {
    expect(photoUrl({ id: "1" })).toBeNull();
  });
  it("reconoce los códigos internos de tienda", () => {
    expect(isInternalCode("24045407")).toBe(true);
    expect(isInternalCode("7702535011089")).toBe(false);
  });
});

describe("azúcar por empaque", () => {
  it("lee el tamaño", () => {
    expect(packSize("400 ml")).toBe(400);
    expect(packSize("1,5 L")).toBe(1500);
    expect(packSize("12 und · 180 g")).toBeNull();
  });
  it("cuenta cucharaditas de 4 g", () => {
    expect(teaspoons({ q: "600 ml", t: [40, 10.17, null, 0, 0, null] })).toBe(15);
    expect(teaspoons({ q: "600 ml" })).toBeNull();
  });
});
