/** Sin .env la app funciona igual; solo no hay cuenta ni historial en la nube. */
export const cloudReady = Boolean(import.meta.env.VITE_FIREBASE_API_KEY && import.meta.env.VITE_FIREBASE_PROJECT_ID);

/** Carga Firebase solo cuando hace falta */
export const cloud = () => (cloudReady ? import("../nube") : Promise.resolve(null));
