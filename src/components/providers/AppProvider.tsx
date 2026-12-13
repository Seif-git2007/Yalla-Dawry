'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { AccountStatus, UserRole } from '@/domain/enums';
import { NotificationItem, UserAccount } from '@/domain/types';

export type SafeUser = Omit<UserAccount, 'password'>;

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  tone: 'success' | 'error' | 'info';
}

interface AppContextValue {
  user: SafeUser | null;
  notifications: NotificationItem[];
  loadingSession: boolean;
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  refreshSession: () => Promise<SafeUser | null>;
  loginDemo: (email: string) => Promise<SafeUser | null>;
  logout: () => Promise<void>;
  resetDemoData: () => Promise<void>;
  toasts: ToastItem[];
  pushToast: (title: string, tone?: ToastItem['tone'], description?: string) => void;
  dismissToast: (id: string) => void;
  isVerifiedRole: (role: UserRole) => boolean;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<SafeUser | null>(null);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loadingSession, setLoadingSession] = useState(true);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const pushToast = useCallback(
    (title: string, tone: ToastItem['tone'] = 'info', description?: string) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { id, title, tone, description }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const refreshSession = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/me', { cache: 'no-store' });
      const data = await res.json();
      setUser(data.user ?? null);
      setNotifications(data.notifications ?? []);
      return data.user ?? null;
    } catch {
      return null;
    } finally {
      setLoadingSession(false);
    }
  }, []);

  useEffect(() => {
    refreshSession();
    try {
      const saved = localStorage.getItem('pitchdeck_theme');
      if (saved === 'light' || saved === 'dark') {
        setTheme(saved);
      }
    } catch {
      // ignore storage errors
    }
  }, [refreshSession]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      const meta = document.querySelector('meta[name="color-scheme"]');
      if (meta) meta.setAttribute('content', next);
      try {
        localStorage.setItem('pitchdeck_theme', next);
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const loginDemo = useCallback(
    async (email: string) => {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password: 'demo123' }),
      });
      const data = await res.json();
      if (!res.ok) {
        pushToast(data.error || 'Could not switch account', 'error');
        return null;
      }
      const nextUser = await refreshSession();
      if (nextUser) {
        pushToast(`Signed in as ${nextUser.fullName}`, 'success', `Active role: ${nextUser.role}`);
      }
      return nextUser;
    },
    [pushToast, refreshSession]
  );

  const logout = useCallback(async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
    setNotifications([]);
    pushToast('Signed out', 'info');
  }, [pushToast]);

  const resetDemoData = useCallback(async () => {
    await fetch('/api/demo/reset', { method: 'POST' });
    await refreshSession();
    pushToast('Demo data reset', 'success', 'All matches, brackets, stats, and queues restored.');
  }, [pushToast, refreshSession]);

  const isVerifiedRole = useCallback(
    (role: UserRole) =>
      Boolean(user && user.role === role && user.status === AccountStatus.VERIFIED),
    [user]
  );

  return (
    <AppContext.Provider
      value={{
        user,
        notifications,
        loadingSession,
        theme,
        toggleTheme,
        refreshSession,
        loginDemo,
        logout,
        resetDemoData,
        toasts,
        pushToast,
        dismissToast,
        isVerifiedRole,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
