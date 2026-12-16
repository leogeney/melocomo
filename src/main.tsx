import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/bricolage-grotesque/standard.css";
import "@fontsource-variable/figtree";
import "./index.css";
import App from "./App";
import { OFFLINE } from "./lib/off";

// Instalable y sin internet (solo en la versión publicada)
if (import.meta.env.PROD && !OFFLINE && "serviceWorker" in navigator)
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => undefined));

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
