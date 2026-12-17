import { useEffect, useState } from "react";
import type { SealKey, Verdict } from "../lib/analyze";
import { cloud, cloudReady } from "../lib/cloud";
import { readLocal, writeLocal } from "../lib/storage";

const KEY = "mlc:historial";
const MAX = 30;

export interface HistoryItem {
  code: string;
  name: string;
  brand: string;
  image: string;
  verdict: Verdict;
  seals: SealKey[];
}

/** Últimos productos consultados: en Firestore si inició sesión; si no, en este navegador. */
export function useHistory(uid: string | undefined) {
  const [items, setItems] = useState<HistoryItem[]>([]);

  useEffect(() => {
    if (!uid || !cloudReady) {
      const saved = readLocal<unknown>(KEY, []);
      setItems(Array.isArray(saved) ? (saved as HistoryItem[]) : []);
      return;
    }
    let stop: (() => void) | undefined;
    let alive = true;
    cloud().then((c) => {
      if (alive) stop = c?.watchHistory(uid, MAX, setItems);
    });
    return () => {
      alive = false;
      stop?.();
    };
  }, [uid]);

  const local = (fn: (prev: HistoryItem[]) => HistoryItem[]) => {
    const saved = readLocal<unknown>(KEY, []);
    const next = fn(Array.isArray(saved) ? (saved as HistoryItem[]) : []).slice(0, MAX);
    writeLocal(KEY, next);
    setItems(next);
    return Promise.resolve();
  };

  return {
    items,
    save: (item: HistoryItem) =>
      uid && cloudReady ? cloud().then((c) => c?.saveHistory(uid, item)) : local((p) => [item, ...p.filter((x) => x.code !== item.code)]),
    remove: (code: string) =>
      uid && cloudReady ? cloud().then((c) => c?.removeHistory(uid, code)) : local((p) => p.filter((x) => x.code !== code)),
  };
}
