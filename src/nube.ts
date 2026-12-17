/**
 * Firebase (opcional). Este archivo se carga solo si el proyecto está configurado, para no hacer lenta la app.
 * Las claves web de Firebase son públicas por diseño: lo que protege los datos son las reglas (firestore.rules).
 */
import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut, type User } from "firebase/auth";
import { collection, deleteDoc, doc, getFirestore, limit, onSnapshot, orderBy, query, serverTimestamp, setDoc } from "firebase/firestore";
import type { HistoryItem } from "./hooks/useHistory";

export const app = initializeApp({
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
});
const auth = getAuth(app);
const db = getFirestore(app);

export type { User };
export const watchUser = (fn: (u: User | null) => void) => onAuthStateChanged(auth, fn);
export const login = () => signInWithPopup(auth, new GoogleAuthProvider());
export const logout = () => signOut(auth);

export const watchHistory = (uid: string, max: number, fn: (items: HistoryItem[]) => void) =>
  onSnapshot(
    query(collection(db, "users", uid, "history"), orderBy("viewedAt", "desc"), limit(max)),
    (snap) => fn(snap.docs.map((d) => ({ ...(d.data() as HistoryItem), code: d.id }))),
    () => fn([])
  );
export const saveHistory = (uid: string, item: HistoryItem) =>
  setDoc(doc(db, "users", uid, "history", item.code), {
    name: item.name.slice(0, 200),
    brand: item.brand.slice(0, 200),
    image: item.image,
    verdict: item.verdict,
    seals: item.seals,
    viewedAt: serverTimestamp(),
  }).catch(() => undefined);
export const removeHistory = (uid: string, code: string) => deleteDoc(doc(db, "users", uid, "history", code));
