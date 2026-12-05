'use client';

import React, {createContext, useCallback, useContext, useState} from 'react';

export interface SessionUser {
  id: string;
  email: string;
  full_name: string;
  role: string;
  email_verified: number;
}

export interface SessionClient {
  id: string;
  user_id: string;
  business_name: string;
  full_name: string;
  email: string;
  whatsapp?: string;
  status?: string;
}

interface AuthContextValue {
  token: string | null;
  user: SessionUser | null;
  client: SessionClient | null;
  setSession: (token: string, user: SessionUser, client: SessionClient | null) => void;
  logout: () => void;
  authFetch: (url: string, init?: RequestInit) => Promise<Response>;
  refreshMe: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({children}: {children: React.ReactNode}) {
  // Stored strictly in JS/React memory (never localStorage or sessionStorage)
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [client, setClient] = useState<SessionClient | null>(null);

  const setSession = useCallback(
    (nextToken: string, nextUser: SessionUser, nextClient: SessionClient | null) => {
      setToken(nextToken);
      setUser(nextUser);
      setClient(nextClient);
    },
    []
  );

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    setClient(null);
  }, []);

  const authFetch = useCallback(
    async (url: string, init: RequestInit = {}) => {
      const headers = new Headers(init.headers);
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
      if (!headers.has('Content-Type') && init.body && typeof init.body === 'string') {
        headers.set('Content-Type', 'application/json');
      }
      return fetch(url, {...init, headers});
    },
    [token]
  );

  const refreshMe = useCallback(async () => {
    if (!token) return;
    const res = await fetch('/api/auth/me', {
      headers: {Authorization: `Bearer ${token}`},
    });
    if (res.ok) {
      const data = await res.json();
      if (data.user) {
        setUser(data.user);
        setClient(data.client || null);
      } else {
        logout();
      }
    }
  }, [token, logout]);

  return (
    <AuthContext.Provider
      value={{token, user, client, setSession, logout, authFetch, refreshMe}}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
