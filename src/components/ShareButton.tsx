import { useState } from "react";

/** Comparte la ficha con el menú del celular; en computador copia el enlace. */
export function ShareButton({ name, word }: { name: string; word: string }) {
  const [msg, setMsg] = useState("Compartir");
  async function share() {
    const url = location.href;
    const text = `¿Me lo como? ${name}: ${word}`;
    try {
      if (navigator.share) return await navigator.share({ title: "¿Me lo como?", text, url });
      await navigator.clipboard.writeText(`${text}\n${url}`);
      setMsg("Enlace copiado");
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
      setMsg("No se pudo compartir");
    }
    setTimeout(() => setMsg("Compartir"), 2500);
  }
  return (
    <button className="pill" onClick={share}>
      {msg}
    </button>
  );
}
