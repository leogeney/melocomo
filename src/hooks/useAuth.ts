import { useEffect, useState } from "react";
import type { User } from "firebase/auth";
import { cloud, cloudReady } from "../lib/cloud";

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    let stop: (() => void) | undefined;
    let alive = true;
    cloud().then((c) => {
      if (alive) stop = c?.watchUser(setUser);
    });
    return () => {
      alive = false;
      stop?.();
    };
  }, []);

  return {
    user,
    enabled: cloudReady,
    login: async () => (await cloud())?.login(),
    logout: async () => (await cloud())?.logout(),
  };
}
