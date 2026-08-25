import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { fetchCurrentUser, loginUser, logoutUser, registerUser } from "../api/auth";
import type { User } from "../api/types";

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, timezone: string) => Promise<void>;
  logout: () => Promise<void>;
  setUser: (user: User | null) => void;
  /**
   * True for exactly one render cycle right after an explicit `login()`
   * call succeeds — never set on initial session restore (page load /
   * refresh) or on register. `ProtectedRoute` consumes and clears it to
   * decide whether to show the one-time welcome transition.
   */
  justLoggedIn: boolean;
  clearJustLoggedIn: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [justLoggedIn, setJustLoggedIn] = useState(false);

  useEffect(() => {
    fetchCurrentUser()
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  async function login(email: string, password: string) {
    const u = await loginUser({ email, password });
    setUser(u);
    setJustLoggedIn(true);
  }

  async function register(email: string, password: string, timezone: string) {
    const u = await registerUser({ email, password, timezone });
    setUser(u);
  }

  async function logout() {
    await logoutUser();
    setUser(null);
    setJustLoggedIn(false);
  }

  function clearJustLoggedIn() {
    setJustLoggedIn(false);
  }

  return (
    <AuthContext.Provider
      value={{ user, loading, login, register, logout, setUser, justLoggedIn, clearJustLoggedIn }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
