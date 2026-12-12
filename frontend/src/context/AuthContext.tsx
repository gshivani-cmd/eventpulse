import React, { createContext, useCallback, useContext, useState } from 'react';
import { AUTH_TOKEN_KEY, AUTH_USER_KEY } from '../services/api';
import { loginUser, registerUser } from '../services/auth.service';
import { User } from '../types';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  justLoggedOut: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (name: string, email: string, password: string) => Promise<User>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function readStoredUser(): User | null {
  try {
    const raw = localStorage.getItem(AUTH_USER_KEY);
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(AUTH_TOKEN_KEY));
  const [user, setUser] = useState<User | null>(() => readStoredUser());
  const [justLoggedOut, setJustLoggedOut] = useState(false);

  const persistSession = useCallback((nextUser: User, nextToken: string) => {
    localStorage.setItem(AUTH_TOKEN_KEY, nextToken);
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify(nextUser));
    setToken(nextToken);
    setUser(nextUser);
    setJustLoggedOut(false);
  }, []);

  const login = useCallback(
    async (email: string, password: string): Promise<User> => {
      const result = await loginUser({ email, password });
      persistSession(result.user, result.token);
      return result.user;
    },
    [persistSession],
  );

  const register = useCallback(
    async (name: string, email: string, password: string): Promise<User> => {
      const result = await registerUser({ name, email, password });
      persistSession(result.user, result.token);
      return result.user;
    },
    [persistSession],
  );

  const logout = useCallback(() => {
    localStorage.removeItem(AUTH_TOKEN_KEY);
    localStorage.removeItem(AUTH_USER_KEY);
    setJustLoggedOut(true);
    setToken(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(token && user),
        isAdmin: user?.role === 'ADMIN',
        justLoggedOut,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
