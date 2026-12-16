import { useCallback, useState } from "react";
import { readLocal, writeLocal } from "../lib/storage";

const KEY = "mlc:lista";

/** Lista de mercado: códigos de barras guardados en este navegador, sin necesidad de cuenta. */
export function useShoppingList() {
  const [codes, setCodes] = useState<string[]>(() => {
    const saved = readLocal<unknown>(KEY, []);
    return Array.isArray(saved) ? saved.filter((x): x is string => typeof x === "string") : [];
  });

  const update = useCallback((fn: (prev: string[]) => string[]) => {
    setCodes((prev) => {
      const next = fn(prev);
      writeLocal(KEY, next);
      return next;
    });
  }, []);

  const toggle = useCallback((code: string) => update((p) => (p.includes(code) ? p.filter((c) => c !== code) : [code, ...p])), [update]);
  const clear = useCallback(() => update(() => []), [update]);
  return { codes, toggle, clear };
}
