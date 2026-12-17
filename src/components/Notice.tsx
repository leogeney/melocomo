import { useState } from "react";
import { readLocal, writeLocal } from "../lib/storage";

const KEY = "mlc:aviso";

/** Aviso de datos: la app no usa cookies, pero sí guarda la lista y el historial en el navegador. */
export function Notice() {
  const [seen, setSeen] = useState(() => readLocal<unknown>(KEY, false) === true);
  if (seen) return null;
  return (
    <section className="cookie" aria-label="Aviso de cookies">
      <p>
        No usamos cookies ni te rastreamos. Tu lista y tu historial se guardan solo en este navegador.
      </p>
      <button
        className="pill"
        onClick={() => {
          writeLocal(KEY, true);
          setSeen(true);
        }}
      >
        Entendido
      </button>
    </section>
  );
}
