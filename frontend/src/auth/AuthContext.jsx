import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { signIn, signUp } from "../services/api";

const AuthContext = createContext(null);
const TOKEN_KEY = "smartcampus360.token";
const USER_KEY = "smartcampus360.user";

function getSavedAuth() {
  if (typeof window === "undefined") return { token: "", user: null };
  const token = window.localStorage.getItem(TOKEN_KEY) || window.sessionStorage.getItem(TOKEN_KEY) || "";
  const savedUser = window.localStorage.getItem(USER_KEY) || window.sessionStorage.getItem(USER_KEY);
  let user = null;
  try { user = savedUser ? JSON.parse(savedUser) : null; } catch { user = null; }
  return { token, user };
}

function clearSavedAuth() {
  window.localStorage.removeItem(TOKEN_KEY);
  window.localStorage.removeItem(USER_KEY);
  window.sessionStorage.removeItem(TOKEN_KEY);
  window.sessionStorage.removeItem(USER_KEY);
}

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(getSavedAuth);

  const logout = useCallback(() => {
    clearSavedAuth();
    setAuth({ token: "", user: null });
  }, []);

  const saveAuth = useCallback((result, rememberMe) => {
    clearSavedAuth();
    const storage = rememberMe ? window.localStorage : window.sessionStorage;
    storage.setItem(TOKEN_KEY, result.token);
    storage.setItem(USER_KEY, JSON.stringify(result.user));
    setAuth({ token: result.token, user: result.user });
    return result.user;
  }, []);

  const login = useCallback(async (email, password, rememberMe) => {
    const result = await signIn(email, password);
    return saveAuth(result, rememberMe);
  }, [saveAuth]);

  const signup = useCallback(async (collegeName, email, password, rememberMe) => {
    const result = await signUp(collegeName, email, password);
    return saveAuth(result, rememberMe);
  }, [saveAuth]);

  useEffect(() => {
    window.addEventListener("smartcampus360:session-expired", logout);
    return () => window.removeEventListener("smartcampus360:session-expired", logout);
  }, [logout]);

  const value = useMemo(() => ({ ...auth, isAuthenticated: Boolean(auth.token), login, signup, logout }), [auth, login, signup, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
