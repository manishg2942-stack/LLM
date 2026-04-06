import { createContext, createElement, useContext, useMemo, useState } from "react";
import authService from "../services/authService";

const AuthContext = createContext(null);
const STORAGE_KEY = "ai-interview-auth";

export function AuthProvider({ children }) {
  const [authState, setAuthState] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : { token: "", user: null };
  });

  const syncState = (nextState) => {
    setAuthState(nextState);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
  };

  const value = useMemo(
    () => ({
      token: authState.token,
      user: authState.user,
      isAuthenticated: Boolean(authState.token),
      async login(credentials) {
        const data = await authService.login(credentials);
        syncState(data);
        return data;
      },
      async register(payload) {
        const data = await authService.register(payload);
        syncState(data);
        return data;
      },
      logout() {
        syncState({ token: "", user: null });
      },
      updateUser(user) {
        syncState({ ...authState, user });
      }
    }),
    [authState]
  );

  return createElement(AuthContext.Provider, { value }, children);
}

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }

  return context;
};
