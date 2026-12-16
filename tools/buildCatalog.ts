/**
 * Arma public/catalogo.json desde el navegador (servidor de desarrollo):
 *   1. Toma lo descargado de las tiendas (window.name, ver README).
 *   2. Cruza por código de barras con Open Food Facts (de a 50 códigos por consulta).
 *   3. Calcula sellos con la tabla nutricional cuando existe.
 *   4. Une todo con buildCatalog() y lo guarda con el endpoint de desarrollo /__save.
 * Uso, en la consola de http://localhost:5173: await (await import("/tools/buildCatalog.ts")).run()
 */
import { analyze, type SealKey } from "../src/lib/analyze";
import { buildCatalog, isFood, type StoreData } from "../src/lib/catalogBuild";
import type { Product } from "../src/lib/off";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const FIELDS = "code,product_name,product_name_es,quantity,nutriments,nova_group,nutriscore_grade,additives_tags,ingredients_text_es,ingredients_text,categories_tags,serving_quantity";

export async function run(onProgress: (msg: string) => void = console.log) {
  const raw = JSON.parse(window.name) as Record<string, { tienda: string; productos: StoreData["productos"] }>;
  const stores: StoreData[] = Object.values(raw).map((v) => ({ store: v.tienda, productos: v.productos }));
  onProgress(`Tiendas: ${stores.map((s) => `${s.store} ${s.productos.length}`).join(", ")}`);

  // Códigos a consultar en Open Food Facts: todos los que no traen sellos del empaque
  const d1WithSeals = new Set(
    stores.filter((s) => s.store === "D1").flatMap((s) => s.productos.filter((p) => p.s && Object.values(p.s).some((v) => String(v).toLowerCase() === "si")).map((p) => String(p.e)))
  );
  const codes = [...new Set(stores.flatMap((s) => s.productos.filter((p) => isFood(p.n, p.cat)).map((p) => String(p.e).replace(/\D/g, ""))))].filter(
    (c) => c.length >= 8 && !d1WithSeals.has(c)
  );
  onProgress(`Consultando ${codes.length} códigos en Open Food Facts…`);

  const offSeals: Record<string, SealKey[]> = {};
  let found = 0;
  let done = 0;
  const chunks: string[][] = [];
  for (let i = 0; i < codes.length; i += 50) chunks.push(codes.slice(i, i + 50));
  // 4 consultas a la vez: el buscador aguanta y baja el tiempo de horas a minutos
  const worker = async () => {
    while (chunks.length) {
      const chunk = chunks.shift()!;
      const params = new URLSearchParams({ q: `code:(${chunk.join(" OR ")})`, page_size: "60", fields: FIELDS });
      let data: { hits?: Product[] } | null = null;
      for (let t = 0; t < 4 && !data; t++) {
        try {
          const r = await fetch(`/offsearch/search?${params}`);
          if (r.ok) data = await r.json();
          else await sleep(3000 * (t + 1));
        } catch {
          await sleep(3000 * (t + 1));
        }
      }
      for (const h of data?.hits ?? []) {
        const p = { ...h, brands: undefined } as Product;
        if (!p.nutriments || p.nutriments["energy-kcal_100g"] === undefined) continue;
        const a = analyze(p);
        if (a.verdict === "sin-datos" || a.suspicious.length) continue;
        offSeals[p.code] = a.seals.map((s) => s.key);
        found++;
      }
      done += chunk.length;
      if ((done / 50) % 20 === 0) onProgress(`  ${done}/${codes.length} · con tabla: ${found}`);
      await sleep(200);
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
  await fetch("/__save?path=off-seals.json", { method: "POST", body: JSON.stringify(offSeals) });
  onProgress(`Open Food Facts: ${found} productos con tabla nutricional`);

  const productos = buildCatalog(stores, offSeals);
  const resumen = {
    total: productos.length,
    porFuente: productos.reduce<Record<string, number>>((m, p) => ((m[p.src ?? "sin-datos"] = (m[p.src ?? "sin-datos"] ?? 0) + 1), m), {}),
    porTienda: productos.reduce<Record<string, number>>((m, p) => (p.st.forEach((s) => (m[s] = (m[s] ?? 0) + 1)), m), {}),
  };
  const body = JSON.stringify({ fecha: new Date().toISOString(), fuentes: "d1.com.co, exito.com, olimpica.com, Open Food Facts", resumen, productos });
  await fetch("/__save?path=catalogo.json", { method: "POST", body });
  onProgress(`Listo: ${JSON.stringify(resumen)} (${Math.round(body.length / 1024)} KB)`);
  return resumen;
}
