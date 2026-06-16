import { createContext, useContext, useEffect, useState } from "react";

import { loginRequest, meRequest, refreshRequest, registerRequest, updateMeRequest } from "../api/auth";
import { clearTokens, getRefreshToken, setAccessToken, setRefreshToken } from "../api/tokenStore";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const bootstrap = async () => {
      const refresh = getRefreshToken();
      if (!refresh) {
        setLoading(false);
        return;
      }
      try {
        const { data } = await refreshRequest(refresh);
        setAccessToken(data.access);
        const me = await meRequest();
        setUser(me.data);
      } catch {
        clearTokens();
      } finally {
        setLoading(false);
      }
    };
    bootstrap();
  }, []);

  const login = async (email, password) => {
    const { data } = await loginRequest({ email, password });
    setAccessToken(data.access);
    setRefreshToken(data.refresh);
    setUser(data.user);
    return data.user;
  };

  const register = async (payload) => {
    await registerRequest(payload);
    return login(payload.email, payload.password);
  };

  const logout = () => {
    clearTokens();
    setUser(null);
  };

  const updateUser = async (payload) => {
    const { data } = await updateMeRequest(payload);
    setUser(data);
    return data;
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth deve ser usado dentro de um AuthProvider");
  }
  return ctx;
}
