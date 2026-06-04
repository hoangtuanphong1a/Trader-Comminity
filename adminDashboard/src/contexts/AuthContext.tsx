import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from "react";
import { User, LoginResponse } from "../types";
import api, { setAccessToken, setAuthFailureHandler } from "../services/api";

interface AuthContextType {
  user: User | null;
  login: (username: string, password: string, twoFactorCode?: string) => Promise<void>;
  logout: () => Promise<void>;
  reloadUser: () => Promise<void>;
  isLoading: boolean;
  twoFactorRequired: boolean;
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [twoFactorRequired, setTwoFactorRequired] = useState(false);

  const clearSession = useCallback(() => {
    setAccessToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    setAuthFailureHandler(() => {
      clearSession();
    });
  }, [clearSession]);

  // On mount: try silent refresh (cookie-based) to restore session
  useEffect(() => {
    (async () => {
      try {
        const res = await api.post<{ accessToken: string }>("/auth/refresh");
        const token = res.data?.accessToken;
        if (token) {
          setAccessToken(token);
          const me = await api.get<User>("/auth/me");
          setUser(me.data);
        }
      } catch {
        clearSession();
      } finally {
        setIsLoading(false);
      }
    })();
  }, [clearSession]);

  const login = useCallback(async (username: string, password: string, twoFactorCode?: string) => {
    setTwoFactorRequired(false);
    try {
      const res = await api.post<LoginResponse>("/auth/login", {
        username,
        password,
        twoFactorCode,
      });
      setAccessToken(res.data.accessToken);
      setUser(res.data.user);
    } catch (err: any) {
      const code = err?.response?.data?.error?.code;
      if (code === "TWO_FACTOR_REQUIRED") {
        setTwoFactorRequired(true);
      }
      throw err;
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post("/auth/logout");
    } catch {
      // Even if request fails, clear local state
    }
    clearSession();
  }, [clearSession]);

  const reloadUser = useCallback(async () => {
    const me = await api.get<User>("/auth/me");
    setUser(me.data);
  }, []);

  return (
    <AuthContext.Provider value={{ user, login, logout, reloadUser, isLoading, twoFactorRequired }}>
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);
