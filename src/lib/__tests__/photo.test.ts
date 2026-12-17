import { describe, expect, it } from "vitest";
import { isInternalCode, type CatalogItem } from "../catalog";
import { pack, unpack } from "../compact";
import { isOtherSize, photoUrl } from "../photo";
import { packSize, teaspoons } from "../sugar";

describe("fotos", () => {
  it("arma la dirección en la tienda que tiene la foto", () => {
    expect(photoUrl({ f: "o685195" }, 600)).toBe("https://olimpica.vteximg.com.br/arquivos/ids/685195-600-600/foto.jpg");
    expect(photoUrl({ f: "d199736" })).toBe("https://d1tiendas.vteximg.com.br/arquivos/ids/199736-300-300/foto.jpg");
  });
  it("marca la foto prestada de otra presentación", () => {
    expect(photoUrl({ f: "~j399594" })).toContain("jumbocolombiaio.vteximg.com.br/arquivos/ids/399594-300");
    expect(isOtherSize({ f: "~j399594" })).toBe(true);
    expect(isOtherSize({ f: "j399594" })).toBe(false);
  });
  it("sin foto, o con un valor raro, devuelve null", () => {
    expect(photoUrl({})).toBeNull();
    expect(photoUrl({ f: "es.21" })).toBeNull();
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

describe("catálogo en formato corto", () => {
  it("queda igual al empacar y desempacar", () => {
    const items: CatalogItem[] = [
      { id: "1", n: "Agua", b: "Brisa", q: "600 ml", c: "Bebidas", st: ["D1", "Éxito"], s: [], src: "natural", f: "o1" },
      { id: "2", n: "Galleta", b: "Noel", q: "", c: "Galletas y ponqués", st: ["Éxito"], s: ["azucares", "edulcorantes"], src: null, duda: 1 },
      { id: "3", n: "Arroz", b: "Diana", q: "1 kg", c: "Despensa", st: ["D1", "Éxito"], s: ["sodio"], src: "analisis", t: [1, null, 0], ns: "a" },
    ];
    expect(unpack(JSON.parse(JSON.stringify(pack(items))))).toEqual(items);
  });
});
