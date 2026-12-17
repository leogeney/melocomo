import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "./hooks/useAuth";
import { useHistory } from "./hooks/useHistory";
import { useCatalog } from "./hooks/useCatalog";
import { useShoppingList } from "./hooks/useShoppingList";
import { analyze } from "./lib/analyze";
import { HOME } from "./lib/home";
import { verdictFromSeals, type CatalogItem } from "./lib/catalog";
import { writeTo } from "./lib/contact";
import { displayName, getProduct, OFFLINE, type Product } from "./lib/off";
import { CatalogBrowser } from "./components/CatalogBrowser";
import { CatalogDetail } from "./components/CatalogDetail";
import { Home, PhotoWall } from "./components/Home";
import { Photo } from "./components/Photo";
import { Notice } from "./components/Notice";
import { ProductDetail } from "./components/ProductDetail";
import { ShoppingList } from "./components/ShoppingList";

const Scanner = lazy(() => import("./components/Scanner").then((m) => ({ default: m.Scanner })));

const LIST_HASH = "#/lista";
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
  const [scanning, setScanning] = useState(false);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [term, setTerm] = useState("");
  const [cat, setCat] = useState("Todas");
  const [showList, setShowList] = useState(location.hash === LIST_HASH);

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
      setShowList(location.hash === LIST_HASH);
      if (!c) setView(null);
      else if (c !== current) openCode(c);
    };
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, [current, openCode]);

  // Título de la pestaña y de Google según lo que se está viendo
  const title = view?.kind === "catalog" ? view.item.n : view?.kind === "off" ? displayName(view.product) : showList ? "Mi lista de mercado" : null;
  useEffect(() => {
    document.title = title ? `${title} | ¿Me lo como?` : "¿Me lo como? Mira qué trae un producto antes de comprarlo";
  }, [title]);

  const back = () => {
    setView(null);
    setShowList(false);
    location.hash = "";
  };

  const search = (t: string) => {
    if (view || showList) back();
    if (!term.trim()) setCat("Todas"); // una búsqueda nueva empieza en todo el catálogo
    setTerm(t);
    window.scrollTo({ top: 0 });
  };
  const openCategory = (c: string) => {
    setCat(c);
    document.getElementById("catalogo")?.scrollIntoView();
  };
  const browsing = term.trim() !== "";

  return (
    <div className="app">
      <header className="top">
        <div className="top-in">
          <a
            href="#"
            className="brand"
            onClick={(e) => {
              e.preventDefault();
              back();
              setTerm("");
              setCat("Todas");
              window.scrollTo({ top: 0 });
            }}
          >
            ¿Me lo como?
          </a>
          <label className="search-box">
            <span className="sr-only">Buscar producto</span>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="1.8" />
              <path d="M20 20l-4-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
            <input id="search" type="search" autoComplete="off" placeholder="Busca un producto o una marca" value={term} onChange={(e) => search(e.target.value)} />
          </label>
          <nav className="top-actions">
            <button className="pill scan" onClick={() => setScanning(true)} aria-label="Escanear código de barras">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M3 7V4h3M21 7V4h-3M3 17v3h3M21 17v3h-3M7 8v8M10 8v8M13 8v8M17 8v8" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
              Escanear
            </button>
            <a className="pill" href={LIST_HASH} onClick={() => setView(null)}>
              Mi lista{listed.length > 0 && <b className="count">{listed.length}</b>}
            </a>
            {user ? (
              <button className="pill" onClick={logout} title={user.email ?? ""}>
                Salir
              </button>
            ) : (
              enabled && (
                <button className="pill" onClick={() => login().catch(() => undefined)}>
                  Entrar
                </button>
              )
            )}
          </nav>
        </div>
      </header>

      <main>
        {loading && <p className="wrap muted status">Buscando producto…</p>}
        {notice && !view && (
          <div className="wrap status">
            <p className="notice">{notice}</p>
          </div>
        )}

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
        ) : showList ? (
          <ShoppingList items={listed} onOpen={openItem} onRemove={list.toggle} onClear={list.clear} />
        ) : (
          <>
            {!browsing && (
              <section className="hero">
                <div className="hero-in">
                  <div className="hero-text">
                    <h1>Antes de comprarlo, míralo aquí.</h1>
                    <p>
                      {HOME.total.toLocaleString("es-CO")} productos de D1, Éxito y Olímpica. Busca uno y la app te dice si te conviene, por qué
                      y qué llevar en su lugar.
                    </p>
                    <button className="cta" onClick={() => setScanning(true)}>
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M3 7V4h3M21 7V4h-3M3 17v3h3M21 17v3h-3M7 8v8M10 8v8M13 8v8M17 8v8" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                      </svg>
                      Escanear un producto
                    </button>
                    <p className="tries">
                      O busca, por ejemplo,{" "}
                      {["Coca Cola", "Chocoramo", "yogurt griego"].map((t, i) => (
                        <span key={t}>
                          {i === 2 ? " o " : i ? ", " : ""}
                          <button onClick={() => search(t)}>{t}</button>
                        </span>
                      ))}
                      .
                    </p>
                  </div>
                  <PhotoWall onOpen={openItem} />
                </div>
              </section>
            )}

            {!browsing && <Home onOpen={openItem} onCategory={openCategory} />}

            {history.items.length > 0 && !browsing && (
              <section className="block history" aria-labelledby="h-history">
                <h2 id="h-history">Lo último que miraste</h2>
                <ul>
                  {history.items.map((h) => (
                    <li key={h.code}>
                      <button className="hist" onClick={() => openCode(h.code)}>
                        <span className="thumb">
                          <Photo item={byId.get(h.code) ?? { id: h.code, n: h.name, b: h.brand }} />
                        </span>
                        <span className="h-name">{h.name}</span>
                      </button>
                      <button className="del" aria-label={`Quitar ${h.name}`} onClick={() => history.remove(h.code)}>
                        ×
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <CatalogBrowser items={items} error={error} term={term} cat={cat} onCat={setCat} onOpen={openItem} />
          </>
        )}
      </main>

      <footer className="foot">
        <div className="foot-in">
          <p className="foot-name">¿Me lo como?</p>
          <p>
            Tablas nutricionales de{" "}
            <a href="https://world.openfoodfacts.org" target="_blank" rel="noreferrer">
              Open Food Facts
            </a>
            . Fotos de catálogo de Olímpica, Jumbo, D1, Mercaldas y Megatiendas. Las marcas y las fotos son de sus dueños y no tienen relación con esta app.
          </p>
          <p>
            Hecha por{" "}
            <a href="https://leogeney.github.io" target="_blank" rel="noreferrer">
              Leonardo Geney
            </a>
            . Código en{" "}
            <a href="https://github.com/leogeney/melocomo" target="_blank" rel="noreferrer">
              GitHub
            </a>
            .
          </p>
          <nav className="foot-links" aria-label="Contacto">
            <button onClick={() => writeTo("¿Me lo como?")}>Escribir un correo</button>
          </nav>
        </div>
      </footer>

      <Notice />

      {scanning && (
        <Suspense fallback={null}>
          <Scanner onCode={openCode} onClose={() => setScanning(false)} />
        </Suspense>
      )}
    </div>
  );
}
