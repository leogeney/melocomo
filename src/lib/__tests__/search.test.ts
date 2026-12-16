import { describe, expect, it } from "vitest";
import { alternatives } from "../alternatives";
import type { CatalogItem } from "../catalog";
import { searchCatalog, suggestTerm } from "../catalog";
import { isDoubtful } from "../catalogBuild";

let id = 0;
const P = (n: string, b: string, c: string, extra: Partial<CatalogItem> = {}): CatalogItem => ({
  id: String(++id), n, b, q: "", c, st: ["D1"], s: [], src: "analisis", ...extra,
});

const items = [
  P("Cocadas Santa Elena Chocolate", "Santa Elena", "Dulces y chocolates", { s: ["azucares"] }),
  P("Gaseosa Coca Cola Original", "Coca Cola", "Bebidas", { s: ["azucares", "sodio"] }),
  P("Agua Brisa", "Brisa", "Bebidas", { src: "natural" }),
  P("Huevo AAA", "Kikes", "Lácteos y huevos", { src: "natural" }),
  P("Huevo Sorpresa de Chocolate", "Ozmo", "Dulces y chocolates", { s: ["azucares"] }),
  P("Yogur Natural", "Alpina", "Lácteos y huevos"),
  P("Galletas de Chocolate", "Noel", "Galletas y ponqués", { s: ["azucares", "saturadas"] }),
  P("Galleta de Avena", "Sanas", "Galletas y ponqués"),
  P("Galleta de Maíz", "Otra", "Galletas y ponqués", { src: "estimado" }),
];
const names = (t: string) => searchCatalog(items, t).map((x) => x.n);

describe("buscador", () => {
  it("coca cola no encuentra cocadas de chocolate", () => {
    expect(names("coca cola")).toEqual(["Gaseosa Coca Cola Original"]);
  });
  it("acepta la marca pegada y sin tildes", () => {
    expect(names("cocacola")).toEqual(["Gaseosa Coca Cola Original"]);
    expect(names("maiz")).toEqual(["Galleta de Maíz"]);
  });
  it("huevos muestra primero los huevos, no el dulce ni todo el pasillo", () => {
    expect(names("huevos")).toEqual(["Huevo AAA", "Huevo Sorpresa de Chocolate"]);
  });
  it("corrige errores de escritura y deja quieto lo que está bien", () => {
    expect(suggestTerm(items, "choclate")).toBe("chocolate");
    expect(suggestTerm(items, "galletas")).toBeNull();
    expect(suggestTerm(items, "xyzqq")).toBeNull();
  });
});

describe("alternativas", () => {
  const get = (n: string) => items.find((x) => x.n === n)!;
  it("recomienda el mismo tipo con mejor veredicto y prefiere datos reales", () => {
    expect(alternatives(get("Galletas de Chocolate"), "evitar", items).map((x) => x.n)).toEqual(["Galleta de Avena"]);
  });
  it("para una gaseosa sin reemplazo recomienda agua", () => {
    expect(alternatives(get("Gaseosa Coca Cola Original"), "evitar", items).map((x) => x.n)).toEqual(["Agua Brisa"]);
  });
  it("no recomienda nada si ya es buena opción", () => {
    expect(alternatives(get("Yogur Natural"), "bien", items)).toEqual([]);
  });
});

describe("datos que no cuadran", () => {
  it("una gaseosa o un energizante sin sellos es dudoso", () => {
    expect(isDoubtful("Gaseosa Seven Up", [])).toBe(true);
    expect(isDoubtful("Bebida Energizante Monster", [])).toBe(true);
  });
  it("con sellos, o en alimentos simples, no hay duda", () => {
    expect(isDoubtful("Gaseosa Seven Up", ["azucares"])).toBe(false);
    expect(isDoubtful("Arroz Diana", [])).toBe(false);
    expect(isDoubtful("Avena Don Pancho Hojuelas", [])).toBe(false);
  });
});
