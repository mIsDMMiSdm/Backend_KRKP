import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import {
  UserRole,
  detectRole,
  getAccessToken,
  refreshSession,
  setAccessToken,
} from "../api/client";

type AuthState = {
  ready: boolean;
  role: UserRole | null;
  login: (email: string, password: string) => Promise<void>;
  register: (payload: Record<string, unknown>) => Promise<void>;
  logout: () => Promise<void>;
  refreshRole: () => Promise<UserRole | null>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [role, setRole] = useState<UserRole | null>(null);

  const refreshRole = useCallback(async () => {
    const token = getAccessToken();
    if (!token) {
      setRole(null);
      return null;
    }
    const next = await detectRole();
    setRole(next);
    return next;
  }, []);

  useEffect(() => {
    (async () => {
      try {
        let token = getAccessToken();
        if (!token) {
          await refreshSession();
          token = getAccessToken();
        }
        if (token) await refreshRole();
        else setRole(null);
      } finally {
        setReady(true);
      }
    })();
  }, [refreshRole]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await fetch(`/auth/login`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) {
      const msg = res.status === 400 ? "Неверный email или пароль." : "Ошибка входа.";
      throw new Error(msg);
    }
    const data = (await res.json()) as { accessToken: string };
    setAccessToken(data.accessToken);
    setRole(await detectRole());
  }, []);

  const register = useCallback(async (payload: Record<string, unknown>) => {
    const res = await fetch(`/auth/register`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error("Не удалось зарегистрироваться.");
    const data = (await res.json()) as { accessToken: string };
    setAccessToken(data.accessToken);
    setRole(await detectRole());
  }, []);

  const logout = useCallback(async () => {
    const token = getAccessToken();
    if (token) {
      await fetch(`/auth/refresh/logout`, {
        method: "POST",
        credentials: "include",
        headers: { Authorization: `Bearer ${token}` },
      });
    }
    setAccessToken(null);
    setRole(null);
  }, []);

  const value = useMemo(
    () => ({ ready, role, login, register, logout, refreshRole }),
    [ready, role, login, register, logout, refreshRole],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("AuthProvider missing");
  return ctx;
}
