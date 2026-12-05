import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { authService, type AccountInfo } from "../services/auth";

interface AuthContextValue {
  account: AccountInfo | null;
  loading: boolean;
  isAdmin: boolean;
  isOrg: boolean;
  login: (email: string, password: string) => Promise<AccountInfo>;
  setAccount: (a: AccountInfo | null) => void;
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [account, setAccount] = useState<AccountInfo | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const me = await authService.me();
      setAccount(me);
    } catch {
      setAccount(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Only hit /me if a token exists — guests never trigger auth requests.
    let hasToken = false;
    try {
      hasToken = Boolean(localStorage.getItem("safepath-token"));
    } catch {
      hasToken = false;
    }
    if (hasToken) void refresh();
    else setLoading(false);
  }, [refresh]);

  const logout = useCallback(async () => {
    await authService.logout();
    setAccount(null);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const account = await authService.login(email, password);
    setAccount(account);
    return account;
  }, []);

  const value = useMemo(
    () => ({ account, loading, isAdmin: account?.role === "admin", isOrg: account?.role === "org", login, setAccount, refresh, logout }),
    [account, loading, login, refresh, logout]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
