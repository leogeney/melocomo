import { useEffect, useState } from "react";
import { collection, deleteDoc, doc, limit, onSnapshot, orderBy, query, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "../firebase";
import type { SealKey, Verdict } from "../lib/analyze";

export interface HistoryItem {
  code: string;
  name: string;
  brand: string;
  image: string;
  verdict: Verdict;
  seals: SealKey[];
}

/** Últimos productos consultados por el usuario (Firestore, en tiempo real). */
export function useHistory(uid: string | undefined) {
  const [items, setItems] = useState<HistoryItem[]>([]);

  useEffect(() => {
    if (!uid || !db) {
      setItems([]);
      return;
    }
    const q = query(collection(db!, "users", uid, "history"), orderBy("viewedAt", "desc"), limit(30));
    return onSnapshot(
      q,
      (snap) => setItems(snap.docs.map((d) => ({ ...(d.data() as HistoryItem), code: d.id }))),
      () => setItems([])
    );
  }, [uid]);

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
        : Promise.resolve(),
    remove: (code: string) => (uid && db ? deleteDoc(doc(db, "users", uid, "history", code)) : Promise.resolve()),
  };
}
