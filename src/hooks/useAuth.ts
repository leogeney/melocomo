import { useEffect, useState } from "react";
import { onAuthStateChanged, signInWithPopup, signOut, type User } from "firebase/auth";
import { auth, firebaseReady, googleProvider } from "../firebase";

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(firebaseReady);

  useEffect(() => {
    if (!auth) return;
    return onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });
  }, []);

  return {
    user,
    loading,
    enabled: firebaseReady,
    login: () => (auth ? signInWithPopup(auth, googleProvider) : Promise.reject(new Error("Firebase no configurado"))),
    logout: () => (auth ? signOut(auth) : Promise.resolve()),
  };
}
