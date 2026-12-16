import { useEffect, useState } from "react";
import { collection, deleteDoc, doc, limit, onSnapshot, orderBy, query, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "../firebase";
import type { SealKey, Verdict } from "../lib/analyze";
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
    if (!uid || !db) {
      const saved = readLocal<unknown>(KEY, []);
      setItems(Array.isArray(saved) ? (saved as HistoryItem[]) : []);
      return;
    }
    const q = query(collection(db!, "users", uid, "history"), orderBy("viewedAt", "desc"), limit(MAX));
    return onSnapshot(
      q,
      (snap) => setItems(snap.docs.map((d) => ({ ...(d.data() as HistoryItem), code: d.id }))),
      () => setItems([])
    );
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
      uid && db
        ? setDoc(doc(db, "users", uid, "history", item.code), {
            name: item.name.slice(0, 200),
            brand: item.brand.slice(0, 200),
            image: item.image,
            verdict: item.verdict,
            seals: item.seals,
            viewedAt: serverTimestamp(),
          }).catch(() => undefined)
        : local((p) => [item, ...p.filter((x) => x.code !== item.code)]),
    remove: (code: string) => (uid && db ? deleteDoc(doc(db, "users", uid, "history", code)) : local((p) => p.filter((x) => x.code !== code))),
  };
}
