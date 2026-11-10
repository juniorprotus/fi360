"use client";

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { UserRole, getDefaultRouteForRole } from "./rbac";
import { API_BASE_URL } from "../apiBase";
import { createAuthSessionSync } from "./session-sync";
import {
  clearUserScopedDataCache,
  setUserScopedDataCacheIdentity,
} from "../api";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  organizationId?: string;
  organizationName?: string;
  plan?: "Starter" | "Professional" | "Enterprise";
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (
    email: string,
    password: string
  ) => Promise<{ success: boolean; user: User; redirectUrl: string }>;
  register: (data: {
    email: string;
    password: string;
    name: string;
    organizationName: string;
  }) => Promise<{ success: boolean; user: User; redirectUrl: string }>;
  logout: () => Promise<void>;
  isAuthenticated: boolean;
  refreshSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const API_BASE = API_BASE_URL;

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const router = useRouter();
  const sessionSyncRef = useRef<ReturnType<typeof createAuthSessionSync> | null>(null);
  const refreshSequenceRef = useRef(0);
  const refreshControllerRef = useRef<AbortController | null>(null);
  const focusCheckAtRef = useRef(0);

  const invalidatePendingRefresh = useCallback(() => {
    refreshSequenceRef.current += 1;
    refreshControllerRef.current?.abort();
    refreshControllerRef.current = null;
  }, []);

  /**
   * Verified session rehydration:
   * Contacts backend /api/auth/me to verify token authenticity and active account status.
   * Never treats browser localStorage as authoritative.
   */
  const refreshSession = useCallback(async () => {
    invalidatePendingRefresh();
    const requestSequence = refreshSequenceRef.current;
    const controller = new AbortController();
    refreshControllerRef.current = controller;
    setUser(null);
    setIsLoading(true);
    try {
      clearUserScopedDataCache();
      const res = await fetch(`${API_BASE!}/api/auth/me`, {
        method: "GET",
        credentials: "include",
        cache: "no-store",
        signal: controller.signal,
      });

      if (!res.ok) {
        if (requestSequence !== refreshSequenceRef.current) return;
        setUser(null);
        return;
      }

      const data = await res.json();
      if (requestSequence !== refreshSequenceRef.current) return;
      if (data.success && data.user) {
        const verifiedUser: User = {
          id: data.user.userId,
          name: data.user.name,
          email: data.user.email,
          role: data.user.role,
          organizationId: data.user.organizationId,
          organizationName: data.user.organizationName,
          plan: data.user.plan || "Professional",
        };
        setUserScopedDataCacheIdentity({
          userId: verifiedUser.id,
          organizationId: verifiedUser.organizationId || "",
        });
        setUser(verifiedUser);
      } else {
        throw new Error("Invalid session verification payload");
      }
    } catch {
      if (requestSequence === refreshSequenceRef.current) setUser(null);
    } finally {
      if (requestSequence === refreshSequenceRef.current) {
        refreshControllerRef.current = null;
        setIsLoading(false);
      }
    }
  }, [invalidatePendingRefresh]);

  useEffect(() => {
    sessionSyncRef.current = createAuthSessionSync(() => {
      void refreshSession();
    });
    const handleFocus = () => {
      const now = Date.now();
      if (now - focusCheckAtRef.current < 1500) return;
      focusCheckAtRef.current = now;
      void refreshSession();
    };
    window.addEventListener("focus", handleFocus);
    const initialRefreshTimer = window.setTimeout(() => {
      void refreshSession();
    }, 0);
    return () => {
      window.clearTimeout(initialRefreshTimer);
      window.removeEventListener("focus", handleFocus);
      sessionSyncRef.current?.close();
      sessionSyncRef.current = null;
      invalidatePendingRefresh();
    };
  }, [refreshSession, invalidatePendingRefresh]);

  /**
   * Production login:
   * Sends credentials to backend /api/auth/login.
   * Rejects on any 401/400.
   */
  const login = async (
    email: string,
    password: string
  ): Promise<{ success: boolean; user: User; redirectUrl: string }> => {
    invalidatePendingRefresh();
    setUser(null);
    setIsLoading(true);
    try {
      clearUserScopedDataCache();
      const res = await fetch(`${API_BASE!}/api/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-FI360-Request": "1",
        },
        credentials: "include",
        cache: "no-store",
        body: JSON.stringify({ email: email.trim(), password }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.message || "Invalid email or password");
      }

      const authenticatedUser: User = {
        id: data.user.userId,
        name: data.user.name,
        email: data.user.email,
        role: data.user.role,
        organizationId: data.user.organizationId,
        organizationName: data.user.organizationName,
        plan: data.user.plan || "Professional",
      };

      setUserScopedDataCacheIdentity({
        userId: authenticatedUser.id,
        organizationId: authenticatedUser.organizationId || "",
      });
      setUser(authenticatedUser);
      sessionSyncRef.current?.announce();

      const redirectUrl =
        data.redirectUrl || getDefaultRouteForRole(authenticatedUser.role);

      return { success: true, user: authenticatedUser, redirectUrl };
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Customer account registration:
   * Dispatches to /api/auth/register.
   */
  const register = async (data: {
    email: string;
    password: string;
    name: string;
    organizationName: string;
  }): Promise<{ success: boolean; user: User; redirectUrl: string }> => {
    invalidatePendingRefresh();
    setUser(null);
    setIsLoading(true);
    try {
      clearUserScopedDataCache();
      const res = await fetch(`${API_BASE!}/api/auth/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-FI360-Request": "1",
        },
        credentials: "include",
        cache: "no-store",
        body: JSON.stringify(data),
      });

      const resData = await res.json();

      if (!res.ok || !resData.success) {
        throw new Error(resData.message || "Registration failed. Please check inputs.");
      }

      const newUser: User = {
        id: resData.user.userId,
        name: resData.user.name,
        email: resData.user.email,
        role: resData.user.role,
        organizationId: resData.user.organizationId,
        organizationName: resData.user.organizationName,
        plan: "Professional",
      };

      setUserScopedDataCacheIdentity({
        userId: newUser.id,
        organizationId: newUser.organizationId || "",
      });
      setUser(newUser);
      sessionSyncRef.current?.announce();

      return {
        success: true,
        user: newUser,
        redirectUrl: resData.redirectUrl || "/dashboard",
      };
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Session termination:
   * Invalidates server cookie and clears client credentials.
   */
  const logout = async () => {
    invalidatePendingRefresh();
    setUser(null);
    setIsLoading(true);
    clearUserScopedDataCache();
    let logoutFailure: Error | undefined;
    try {
      const response = await fetch(`${API_BASE}/api/auth/logout`, {
        method: "POST",
        headers: { "X-FI360-Request": "1" },
        credentials: "include",
        cache: "no-store",
      });
      if (!response.ok) {
        logoutFailure = new Error(
          `The server could not confirm logout (HTTP ${response.status}). Local data was cleared, but the server session may remain active until it expires.`
        );
      } else {
        let logoutConfirmed = false;
        try {
          const result = await response.json() as { success?: boolean };
          logoutConfirmed = result.success === true;
        } catch {
          logoutFailure = new Error(
            "The server returned an invalid logout response. Local data was cleared, but server-side logout could not be confirmed."
          );
        }
        if (!logoutFailure && !logoutConfirmed) {
          logoutFailure = new Error(
            "The server did not confirm logout. Local data was cleared, but the server session may remain active until it expires."
          );
        }
      }
    } catch (error) {
      logoutFailure = new Error(
        `Could not contact the server to revoke your session. Local data was cleared, but the server session may remain active until it expires.${error instanceof Error ? ` ${error.message}` : ""}`
      );
    } finally {
      clearUserScopedDataCache();
      sessionSyncRef.current?.announce();
      setUser(null);
      setIsLoading(false);
      router.push("/login");
    }
    if (logoutFailure) throw logoutFailure;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        login,
        register,
        logout,
        isAuthenticated: !!user,
        refreshSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
