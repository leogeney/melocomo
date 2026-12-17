# ¿Me lo como?

**Pruébala: https://leogeney.github.io/melocomo/**

Analizador de productos empacados de Colombia. Buscas por nombre (filtra mientras escribes) o escaneas el código de barras, y te dice:

- Cuánto azúcar, sodio, grasas saturadas y trans tiene, por 100 g y por porción.
- Qué **sellos de advertencia** le corresponden según la Res. 810 de 2021 y la Res. 2492 de 2022 (Minsalud).
- Por qué es dañino en exceso y qué % del máximo diario aporta (recomendaciones OMS, adulto).
- Un veredicto: **Buena opción**, **De vez en cuando** o **Evitar**.
- **Alternativas del mismo tipo** que sí son "buena opción", solo con datos reales (nunca con sellos estimados).
- **Fotos de catálogo** con fondo blanco en 13.320 productos, enlazadas por código de barras. Sin foto, muestra la marca en letras.
- **Cucharaditas de azúcar** del empaque completo, tabla nutricional, Nutri-Score y NOVA en 5.533 productos.
- Ordena por menos azúcar, menos sodio o más proteína.
- **Mi lista de mercado**, con un resumen de qué tan sano va el carrito. Se guarda en el navegador, sin cuenta.
- Corrige errores de escritura ("choclate") y acepta marcas pegadas ("cocacola").
- **Se instala en el celular y funciona sin internet** después de abrirla una vez.
- **Consejos con IA** en cada producto (Gemini vía Firebase AI Logic): cuándo y cuánto comerlo, cómo compensar y una alternativa más sana. Sin IA configurada, la app da consejos armados con reglas a partir del análisis.
- **Catálogo de D1, Éxito y Olímpica** con buscador instantáneo y filtros por categoría, tienda y veredicto.
- Historial de productos consultados: en el navegador, o en Firestore si se configura Firebase y la persona entra con Google.

Datos: [Open Food Facts](https://world.openfoodfacts.org) (base abierta, filtrada a productos vendidos en Colombia). La búsqueda usa su buscador nuevo (search.openfoodfacts.org) a través de `/offsearch`: en local lo resuelve el proxy de `vite.config.ts` y en producción la función de `functions/`. La consulta por código de barras va directo a la API.

La app valida los datos: si un valor es imposible (por ejemplo, más sodio que la sal pura), lo ignora y lo avisa.

## Stack

React 18 + TypeScript + Vite · Firebase Auth (Google) · Firestore · Firebase Hosting · @zxing/browser (escáner) · Vitest.

## Correrlo en local

En Windows: doble clic en `iniciar.bat` (instala dependencias la primera vez y abre la app). Sin `.env` funciona todo menos el login y el historial.

```bash
npm install
cp .env.example .env   # y llena las variables (paso 2 abajo)
npm run dev
```

Tests del motor de análisis:

```bash
npm test
```

## Publicación

Cada `git push` a `main` corre las pruebas y publica en GitHub Pages (`.github/workflows/publicar.yml`). No necesita Firebase.

## Subirlo a Firebase (opcional: login, historial en la nube y consejos con IA)

1. **Crea el proyecto** en https://console.firebase.google.com → "Agregar proyecto".
2. **Registra una app web** (ícono `</>`), copia el objeto `firebaseConfig` y pásalo a `.env`:
   ```
   VITE_FIREBASE_API_KEY=...
   VITE_FIREBASE_AUTH_DOMAIN=tu-proyecto.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=tu-proyecto
   VITE_FIREBASE_STORAGE_BUCKET=tu-proyecto.firebasestorage.app
   VITE_FIREBASE_MESSAGING_SENDER_ID=...
   VITE_FIREBASE_APP_ID=...
   ```
3. **Authentication** → Comenzar → Método de acceso → habilita **Google**.
4. **Firestore Database** → Crear base de datos → modo producción → región `southamerica-east1` (São Paulo, la más cercana).
5. En `.firebaserc` cambia `TU-PROJECT-ID` por el ID de tu proyecto.
6. Cambia el proyecto al plan **Blaze** (pago por uso; esta app cabe en la capa gratuita). Lo exige la Cloud Function `offsearch`, que hace de proxy del buscador de Open Food Facts porque ese buscador no permite llamadas directas desde el navegador (CORS).
7. Despliega:
   ```bash
   npm install -g firebase-tools
   firebase login
   cd functions && npm install && cd ..
   npm run build
   firebase deploy
   ```
   Esto sube la app a Hosting, la función `offsearch` y las reglas de Firestore.
8. **IA (consejos):** en la consola de Firebase ve a *AI Services → AI Logic → Get started* y elige **Gemini Developer API** (no requiere plan de pago). AI Logic exige **App Check**: crea una clave de reCAPTCHA Enterprise para tu dominio (*Security → App Check → Apps*) y ponla en `.env`:
   ```
   VITE_RECAPTCHA_ENTERPRISE_KEY=...
   VITE_GEMINI_MODEL=gemini-3.5-flash-lite
   ```
   En local, registra un token de depuración de App Check (la consola del navegador lo muestra). Si la IA no está lista, la app sigue funcionando con los consejos por reglas.
9. Tu app queda en `https://tu-proyecto.web.app`. Agrega ese dominio en Authentication → Configuración → Dominios autorizados si no aparece.

> La cámara del escáner solo funciona en HTTPS (Firebase Hosting ya lo es) o en `localhost`.

## Catálogo de productos

`public/catalogo.json` tiene **39.187 productos** de comida y bebida de **D1, Éxito y Olímpica** (descargados el 18/10/2026), unidos por código de barras.

| Fuente de los sellos | Productos |
|---|---|
| Sellos del empaque (D1) | 426 |
| Tabla nutricional (Open Food Facts) | 4.799 |
| Natural / un ingrediente | 6.874 |
| Estimado | 16.936 |
| Sin datos | 10.152 |

D1 publica los sellos de cada producto, pero en muchos deja todo en "No" por defecto (incluso en Snickers o Froot Loops), así que solo se usan cuando marca al menos un "Sí".
Ara no tiene tienda en línea (solo ofertas en su app), por eso no está.

De dónde salen los sellos de cada producto (campo `src`):

| Fuente | Qué significa |
|---|---|
| `empaque` | Sellos oficiales que D1 publica en cada producto (los del empaque). |
| `analisis` | Calculados con la tabla nutricional de Open Food Facts (mismo código de barras). |
| `natural` | Alimento natural o de un ingrediente (arroz, huevos, leche, fruta…): no lleva sellos. |
| `estimado` | Probables según productos parecidos que sí tienen tabla (mismo tipo: "queso doble crema", "salsa de tomate"…); si no hay suficientes, por reglas del tipo de producto. Validado contra los productos con tabla: acierta el veredicto el **67 %** de las veces. La app lo marca como estimado. |
| `null` | No hay cómo saberlo: "Sin datos". |

**Datos que se contradicen.** Open Food Facts es colaborativa y tiene fichas mal cargadas: una gaseosa o un energizante podían salir como "buena opción". Si el dato dice "sin sellos" pero ese tipo de producto casi siempre los lleva, la app no lo aprueba: muestra "Revisa el empaque" (campo `duda`, 435 productos). `npx tsx tools/revisarCatalogo.ts` repite esta revisión.

Las fotos son las de catálogo de Olímpica, Jumbo, D1, Mercaldas y Megatiendas (tiendas cuyo `robots.txt` permite consultar su catálogo). No se copian: el campo `f` guarda la tienda y el número de la imagen. Pertenecen a las tiendas y a las marcas. `npx tsx tools/fotosTiendas.ts` las actualiza y `npx tsx tools/agregarTablas.ts` actualiza las tablas nutricionales.

## Calidad y seguridad

`npm run build` termina con `tools/revisarSitio.mjs`, que detiene la publicación si encuentra claves en el código, enlaces internos rotos, páginas sin título o descripción, imágenes sin texto alternativo o direcciones sin HTTPS.

- Reglas CSP: solo código propio y solo HTTPS. GitHub Pages redirige de http a https.
- No hay cookies, formularios ni servidor propio. El correo de contacto se arma al tocar el botón para que no lo recojan los robots de spam.
- Firebase se descarga solo si está configurado. El catálogo se publica en formato corto (`src/lib/compact.ts`).
- Página 404 propia (`404.html`).

### Regenerar el catálogo

1. Con `npm run dev` corriendo, en el navegador abre cada tienda y descarga su catálogo con la API pública de VTEX (`/api/catalog_system/pub/products/search/<categoría>`), guardando el resultado en `window.name` como `{ D1: {...}, Olimpica: {...}, Exito: {...} }`.
2. Abre `http://localhost:5173` en la misma pestaña y en la consola corre:
   ```js
   await (await import("/tools/buildCatalog.ts")).run()
   ```
3. El resultado queda en `tools/data/catalogo.json` (y los sellos de Open Food Facts en `tools/data/off-seals.json`); cópialo a `public/catalogo.json`.

## Estructura

```
src/
  lib/analyze.ts        Motor: sellos, mensajes de salud, veredicto (probado en __tests__)
  lib/off.ts            Cliente de Open Food Facts (búsqueda, código, alternativas) con caché
  lib/advice.ts         Consejos: Gemini (Firebase AI Logic) o reglas como respaldo
  lib/catalog.ts        Catálogo: tipos, búsqueda local, veredicto por sellos
  lib/catalogBuild.ts   Arma el catálogo: limpia nombres, categorías, sellos estimados
  components/Photo.tsx  Foto real del producto, o la marca en letras si no hay
  components/Home.tsx   Portada: muro de fotos, categorías, cambios y azúcar
  hooks/useAuth.ts      Login con Google
  hooks/useHistory.ts   Historial en Firestore: users/{uid}/history/{codigo}
  components/           CatalogBrowser, CatalogDetail, Scanner, ProductDetail, Seals, VerdictBadge
firestore.rules         Cada usuario solo lee/escribe su historial
```

## Cómo decide

| Sello | Límite (Res. 810/2021 mod. 2492/2022) |
|---|---|
| Exceso en azúcares | azúcares libres ≥ 10 % de la energía |
| Exceso en sodio | ≥ 1 mg/kcal o ≥ 300 mg/100 g (sólidos); bebidas sin calorías ≥ 40 mg/100 ml |
| Exceso en grasas saturadas | ≥ 10 % de la energía |
| Exceso en grasas trans | ≥ 1 % de la energía |
| Contiene edulcorante | cualquier cantidad |

Los sellos solo aplican si el nutriente fue añadido; la app lo revisa en la lista de ingredientes (si no hay ingredientes, marca el sello como "estimado"). Open Food Facts da azúcares totales, no libres, así que en lácteos y frutas sin azúcar añadido no pone sello.

Veredicto: suma sellos (trans pesa doble), ultraprocesado (NOVA 4) y Nutri-Score D/E; resta por Nutri-Score A/B.

## Límites conocidos

- Open Food Facts permite ~10 búsquedas por minuto por IP; la app espera 0,5 s después de que dejas de escribir y guarda resultados en caché.
- Si un producto no está en la base, la app lo indica; se puede agregar en openfoodfacts.org.
- Información general, no reemplaza a un nutricionista.
