import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "./hooks/useAuth";
import { useHistory } from "./hooks/useHistory";
import { useCatalog } from "./hooks/useCatalog";
import { useShoppingList } from "./hooks/useShoppingList";
import { analyze } from "./lib/analyze";
import { verdictFromSeals, type CatalogItem } from "./lib/catalog";
import { displayName, getProduct, OFFLINE, type Product } from "./lib/off";
import { CatalogBrowser } from "./components/CatalogBrowser";
import { CatalogDetail } from "./components/CatalogDetail";
import { Pack } from "./components/Pack";
import { ProductDetail } from "./components/ProductDetail";
import { ShoppingList } from "./components/ShoppingList";
import { VerdictBadge } from "./components/VerdictBadge";

const Scanner = lazy(() => import("./components/Scanner").then((m) => ({ default: m.Scanner })));

const codeFromHash = () => location.hash.match(/^#\/p\/(\d{6,14})$/)?.[1] ?? null;

type View = { kind: "catalog"; item: CatalogItem } | { kind: "off"; product: Product } | null;

export default function App() {
  const { user, enabled, login, logout } = useAuth();
  const history = useHistory(user?.uid);
  const { items, error } = useCatalog();
  const byId = useMemo(() => new Map((items ?? []).map((it) => [it.id, it])), [items]);
  const list = useShoppingList();
  const listed = useMemo(() => list.codes.map((c) => byId.get(c)).filter((x): x is CatalogItem => Boolean(x)), [list.codes, byId]);
  const [view, setView] = useState<View>(null);
  // Tres ejemplos conocidos para la portada: uno por veredicto
  const showcase = useMemo(() => {
    const list = items ?? [];
    const pick = (re: RegExp, v: string) => list.find((it) => re.test(it.n) && verdictFromSeals(it.s, it.src) === v);
    return [
      pick(/^gaseosa coca-cola sabor original/i, "evitar"),
      pick(/^cereal chocapic con sabor a chocolate/i, "moderacion"),
      pick(/^huevo aaa/i, "bien") ?? pick(/^huevo/i, "bien"),
    ].filter((x): x is CatalogItem => Boolean(x));
  }, [items]);
  const [scanning, setScanning] = useState(false);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [term, setTerm] = useState("");

  const goTo = (code: string) => {
    if (codeFromHash() !== code) location.hash = `/p/${code}`;
    window.scrollTo({ top: 0 });
  };

  const openItem = useCallback(
    (it: CatalogItem) => {
      setView({ kind: "catalog", item: it });
      goTo(it.id);
      history.save({ code: it.id, name: it.n, brand: it.b, image: "", verdict: verdictFromSeals(it.s, it.src), seals: it.s });
    },
    [history.save] // eslint-disable-line react-hooks/exhaustive-deps
  );

  /** Código escaneado o enlace directo: primero el catálogo de las tiendas, si no, Open Food Facts */
  const openCode = useCallback(
    async (code: string) => {
      setScanning(false);
      setNotice(null);
      const it = byId.get(code);
      if (it) return openItem(it);
      if (!items) return; // el catálogo aún carga; el efecto lo reintenta
      if (OFFLINE) return setNotice(`El código ${code} no está en el catálogo de D1, Éxito y Olímpica.`);
      setLoading(true);
      try {
        const p = await getProduct(code);
        if (p) {
          setView({ kind: "off", product: p });
          goTo(code);
          const a = analyze(p);
          history.save({ code, name: displayName(p), brand: p.brands?.split(",")[0] ?? "", image: "", verdict: a.verdict, seals: a.seals.map((s) => s.key) });
        } else setNotice(`El código ${code} no está en las tiendas ni en Open Food Facts.`);
      } catch (e) {
        setNotice((e as Error).message);
      } finally {
        setLoading(false);
      }
    },
    [byId, items, openItem] // eslint-disable-line react-hooks/exhaustive-deps
  );

  // Enlaces directos y botón Atrás del navegador
  const current = view?.kind === "catalog" ? view.item.id : view?.kind === "off" ? view.product.code : null;
  useEffect(() => {
    const sync = () => {
      const c = codeFromHash();
      if (!c) setView(null);
      else if (c !== current) openCode(c);
    };
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, [current, openCode]);

  const back = () => {
    setView(null);
    location.hash = "";
  };

  return (
    <div className="app">
      <header className="top">
        <a href="#" className="brand" onClick={back}>
          ¿Me lo como<span>?</span>
        </a>
        <div className="top-actions">
          {user ? (
            <button className="ghost" onClick={logout} title={user.email ?? ""}>
              Salir
            </button>
          ) : (
            enabled && (
              <button className="ghost" onClick={() => login().catch(() => undefined)}>
                Entrar para guardar historial
              </button>
            )
          )}
        </div>
      </header>

      <main className="wrap">
        {loading && <p className="muted">Buscando producto…</p>}
        {notice && !view && <p className="notice">{notice}</p>}

        {view?.kind === "catalog" ? (
          <CatalogDetail
            item={view.item}
            items={items}
            saved={list.codes.includes(view.item.id)}
            onSave={() => list.toggle(view.item.id)}
            onBack={back}
            onOpen={openItem}
          />
        ) : view?.kind === "off" ? (
          <ProductDetail product={view.product} items={items} onBack={back} onOpen={openItem} />
        ) : (
          <>
            <section className="hero">
              <div className="hero-text">
                <h1>Antes de comprarlo, míralo aquí.</h1>
                <p>
                  {items ? items.length.toLocaleString("es-CO") : "Miles de"} productos de D1, Éxito y Olímpica con sus sellos de advertencia. Busca uno y
                  mira si te conviene.
                </p>
                <button className="primary scan-btn" onClick={() => setScanning(true)}>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M3 7V4h3M21 7V4h-3M3 17v3h3M21 17v3h-3M7 8v8M10 8v8M13 8v8M17 8v8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                  </svg>
                  {OFFLINE ? "Buscar por código de barras" : "Escanear código de barras"}
                </button>
              </div>
              {showcase.length === 3 && (
                <div className="showcase" aria-label="Ejemplos">
                  {showcase.map((it) => {
                    const v = verdictFromSeals(it.s, it.src);
                    return (
                      <button key={it.id} className={`show s-${v}`} onClick={() => openItem(it)} title={it.n}>
                        <Pack name={it.n} category={it.c} size={92} />
                        <VerdictBadge verdict={v} />
                      </button>
                    );
                  })}
                </div>
              )}
            </section>

            {listed.length > 0 && !term && (
              <ShoppingList items={listed} onOpen={openItem} onRemove={list.toggle} onClear={list.clear} />
            )}

            {history.items.length > 0 && !term && (
              <section className="history">
                <h2>Consultados recientemente</h2>
                <ul>
                  {history.items.map((h) => (
                    <li key={h.code}>
                      <button className="hist" onClick={() => openCode(h.code)}>
                        <div className="thumb pack-bg">
                          <Pack name={h.name} size={56} />
                        </div>
                        <span className="h-name">{h.name}</span>
                        <VerdictBadge verdict={h.verdict} />
                      </button>
                      <button className="del" aria-label={`Quitar ${h.name}`} onClick={() => history.remove(h.code)}>
                        ×
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <CatalogBrowser items={items} error={error} term={term} onTerm={setTerm} onOpen={openItem} />
          </>
        )}
      </main>

      {scanning && (
        <Suspense fallback={null}>
          <Scanner onCode={openCode} onClose={() => setScanning(false)} />
        </Suspense>
      )}
    </div>
  );
}
