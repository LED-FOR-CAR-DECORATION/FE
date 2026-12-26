"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { authService, normalizeUserRole } from "@/features/auth/services/auth.service";
import type { AuthUser } from "@/features/auth/types";
import { apiGetMyProfile, apiUpdateMyCover, apiUpdateMyProfile } from "@/lib/api/addresses";
import { clearQueryCache } from "@/lib/query/client";
import { avatarForUpdate } from "@/features/profile/avatarUrl";
import { clearSession, clearTokens, emitAuthChanged, getSessionToken, loadSession, saveSession, SESSION_EXPIRED_EVENT } from "@/lib/auth/session";

/** `avatarUrl` bỏ trống (undefined) thì giữ avatar hiện tại; `null` thì xóa avatar. */
export type ProfileUpdate = Pick<AuthUser, "fullName" | "phoneNumber" | "dateOfBirth"> & { avatarUrl?: string | null };

interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (user: AuthUser) => void;
  updateProfile: (profile: ProfileUpdate) => Promise<void>;
  /** Đổi (URL) hoặc xóa (null) ảnh đại diện, giữ nguyên các thông tin khác. */
  updateAvatar: (avatarUrl: string | null) => Promise<void>;
  /** Đổi (URL) hoặc xóa (null) ảnh bìa. */
  updateCover: (coverUrl: string | null) => Promise<void>;
  /** Tải lại hồ sơ từ /api/users/me. */
  refreshProfile: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function mergeRemoteProfile(
  base: AuthUser,
  remoteProfile: NonNullable<Awaited<ReturnType<typeof apiGetMyProfile>>>,
): AuthUser {
  return {
    ...base,
    userId: remoteProfile.accountId ? String(remoteProfile.accountId) : base.userId,
    email: remoteProfile.email ?? base.email,
    fullName: remoteProfile.name ?? base.fullName,
    phoneNumber: remoteProfile.phone ?? undefined,
    avatarUrl: remoteProfile.avatar ?? undefined,
    coverUrl: remoteProfile.cover ?? undefined,
    role: remoteProfile.roles?.length ? normalizeUserRole(remoteProfile.roles, base.role) : base.role,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const sessionVersion = useRef(0);

  useEffect(() => {
    let cancelled = false;
    const version = sessionVersion.current;
    const isStale = () => cancelled || sessionVersion.current !== version;
    const handleExpired = () => {
      ++sessionVersion.current;
      setUser(null);
      setIsLoading(false);
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, handleExpired);
    (async () => {
      const saved = loadSession();
      if (saved) {
        try {
          const token = await getSessionToken();
          if (isStale()) return;
          if (!token) {
            clearSession();
            setUser(null);
            setIsLoading(false);
            return;
          }
          setUser(saved);
          const remoteProfile = await apiGetMyProfile();
          if (remoteProfile && !isStale()) {
            const hydrated = mergeRemoteProfile(saved, remoteProfile);
            saveSession(hydrated);
            setUser(hydrated);
            setIsLoading(false);
            return;
          }
        } catch {
          // Fallback to saved session if profile fetch fails temporarily
        }
      }
      if (!isStale()) {
        setUser(loadSession());
        setIsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
      window.removeEventListener(SESSION_EXPIRED_EVENT, handleExpired);
    };
  }, []);

  const login = useCallback((nextUser: AuthUser) => {
    const version = ++sessionVersion.current;
    clearQueryCache();
    saveSession(nextUser);
    setUser(nextUser);
    setIsLoading(false);
    emitAuthChanged(true);
    void apiGetMyProfile()
      .then((remoteProfile) => {
        if (!remoteProfile || sessionVersion.current !== version) return;
        const hydrated = mergeRemoteProfile(nextUser, remoteProfile);
        saveSession(hydrated);
        setUser(hydrated);
      })
      .catch(() => {});
  }, []);

  const refreshProfile = useCallback(async () => {
    const version = sessionVersion.current;
    const remoteProfile = await apiGetMyProfile();
    const saved = loadSession();
    if (!remoteProfile || !saved || sessionVersion.current !== version) return;
    const hydrated = mergeRemoteProfile(saved, remoteProfile);
    saveSession(hydrated);
    setUser(hydrated);
  }, []);

  const updateProfile = useCallback(
    async (profile: ProfileUpdate) => {
      // PUT thay toàn bộ hồ sơ: không gửi avatar thì backend xóa avatar đang có.
      const avatarUrl = avatarForUpdate(profile.avatarUrl, loadSession()?.avatarUrl);
      const updated = await apiUpdateMyProfile({
        name: profile.fullName,
        phone: profile.phoneNumber || null,
        avatarUrl,
      });
      setUser((currentUser) => {
        if (!currentUser) return currentUser;
        const nextUser: AuthUser = {
          ...currentUser,
          fullName: updated?.name ?? profile.fullName,
          phoneNumber: updated ? (updated.phone ?? undefined) : profile.phoneNumber,
          dateOfBirth: profile.dateOfBirth,
          avatarUrl: updated ? (updated.avatar ?? undefined) : (avatarUrl ?? undefined),
          coverUrl: updated ? (updated.cover ?? undefined) : currentUser.coverUrl,
        };
        saveSession(nextUser);
        return nextUser;
      });
    },
    [],
  );

  const updateAvatar = useCallback(
    async (avatarUrl: string | null) => {
      const saved = loadSession();
      if (!saved) throw new Error("Phiên đăng nhập đã hết. Vui lòng đăng nhập lại.");
      await updateProfile({
        fullName: saved.fullName,
        phoneNumber: saved.phoneNumber,
        dateOfBirth: saved.dateOfBirth,
        avatarUrl,
      });
    },
    [updateProfile],
  );

  const updateCover = useCallback(async (coverUrl: string | null) => {
    const updated = await apiUpdateMyCover(coverUrl);
    setUser((currentUser) => {
      if (!currentUser) return currentUser;
      const nextUser: AuthUser = updated ? mergeRemoteProfile(currentUser, updated) : { ...currentUser, coverUrl: coverUrl ?? undefined };
      saveSession(nextUser);
      return nextUser;
    });
  }, []);

  const logout = useCallback(async () => {
    ++sessionVersion.current;
    const pending = authService.logout();
    clearTokens();
    clearSession();
    clearQueryCache();
    setUser(null);
    setIsLoading(false);
    emitAuthChanged(false);
    await pending;
  }, []);

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: user !== null, isLoading, login, updateProfile, updateAvatar, updateCover, refreshProfile, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuthContext(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuthContext must be used inside <AuthProvider>");
  return context;
}
