import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { call, type User } from './api';

type Session = {
  user: User | null;
  ready: boolean;
  setUser: (u: User | null) => void;
  signOut: () => Promise<void>;
};

const SessionContext = createContext<Session>({ user: null, ready: false, setUser: () => {}, signOut: async () => {} });

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    call<{ user: User | null }>('me')
      .then((r) => setUser(r.user))
      .catch(() => setUser(null))
      .finally(() => setReady(true));
  }, []);

  const signOut = useCallback(async () => {
    await call('logout').catch(() => undefined);
    setUser(null);
  }, []);

  return <SessionContext.Provider value={{ user, ready, setUser, signOut }}>{children}</SessionContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useSession() {
  return useContext(SessionContext);
}
