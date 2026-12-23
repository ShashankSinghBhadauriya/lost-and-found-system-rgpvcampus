import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  DEMO_USERS,
  db,
  ensureSeeded,
  getActiveUserId,
  recalculateAllMatches,
  resetDemoDatabase,
  setActiveUserId,
} from '../lib/db';
import { fetchAiStatus, type AiStatusResponse } from '../lib/aiClient';
import { auth, googleProvider, popupResolver, syncGoogleUserProfile } from '../lib/firebase';
import type {
  AppNotification,
  ClaimRecord,
  ItemReport,
  MatchRecord,
  UserProfile,
} from '../lib/types';

export type ThemeMode = 'light' | 'dark';

interface AppContextValue {
  ready: boolean;
  authReady: boolean;
  authLoading: boolean;
  firebaseUser: User | null;
  googleProfile: UserProfile | null;
  signInWithGoogle: () => Promise<{ ok: boolean; error?: string; code?: string }>;
  signOutGoogle: () => Promise<void>;
  theme: ThemeMode;
  toggleTheme: () => void;
  aiStatus: AiStatusResponse;
  users: UserProfile[];
  activeUser: UserProfile;
  switchUser: (userId: string) => Promise<void>;
  items: ItemReport[];
  matches: MatchRecord[];
  claims: ClaimRecord[];
  notifications: AppNotification[];
  unreadCount: number;
  refreshData: () => Promise<void>;
  recalculateAndRefresh: () => Promise<MatchRecord[]>;
  resetDemo: () => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  dismissMatch: (matchId: string) => Promise<void>;
  addNotification: (payload: Omit<AppNotification, 'id' | 'createdAt' | 'read'>) => Promise<void>;
  getUserById: (id: string) => UserProfile | undefined;
  getItemById: (id: string) => ItemReport | undefined;
}

const THEME_STORAGE_KEY = 'campusfind_theme';

const AppContext = createContext<AppContextValue | null>(null);

function getInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // ignore storage errors
  }
  return 'light';
}

function buildInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function mapFirebaseUserToProfile(user: User): UserProfile {
  const name = user.displayName?.trim() || user.email?.split('@')[0] || 'Google User';
  return {
    id: user.uid,
    name,
    email: user.email || '',
    enrollmentNo: 'Google Account',
    branch: 'Verified Sign-In',
    semester: 'Campus Member',
    initials: buildInitials(name),
    avatarColor: '#4F46E5',
    photoUrl: user.photoURL || null,
    isGoogleAccount: true,
  };
}

function friendlyAuthError(err: unknown): { message: string; code: string } {
  const code = typeof err === 'object' && err && 'code' in err ? String((err as { code: unknown }).code) : '';
  if (code === 'auth/popup-closed-by-user') {
    return {
      code,
      message: 'The Google sign-in window closed before finishing. Allow popups for this site, avoid closing the popup early, or open the app in a new browser tab to sign in.',
    };
  }
  if (code === 'auth/cancelled-popup-request') {
    return { code, message: 'Another sign-in window is already open. Complete it or try again.' };
  }
  if (code === 'auth/popup-blocked') {
    return {
      code,
      message: 'Your browser blocked the Google sign-in popup. Allow popups or open the app in a new tab.',
    };
  }
  if (code === 'auth/unauthorized-domain') {
    return { code, message: 'This domain is not yet authorized in Firebase Auth settings.' };
  }
  if (code === 'auth/network-request-failed') {
    return { code, message: 'Network error during Google sign-in. Check your connection and try again.' };
  }
  return { code, message: 'Could not sign in with Google. Please try again.' };
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);
  const [aiStatus, setAiStatus] = useState<AiStatusResponse>({
    geminiConfigured: false,
    groqConfigured: false,
    geminiModel: 'gemini-3.1-flash-lite',
    groqModel: 'openai/gpt-oss-20b',
  });
  const [dbUsers, setDbUsers] = useState<UserProfile[]>(DEMO_USERS);
  const [activeUserId, setActiveUserIdState] = useState<string>(DEMO_USERS[0].id);
  const [items, setItems] = useState<ItemReport[]>([]);
  const [matches, setMatches] = useState<MatchRecord[]>([]);
  const [claims, setClaims] = useState<ClaimRecord[]>([]);
  const [allNotifications, setAllNotifications] = useState<AppNotification[]>([]);

  const googleProfile = useMemo(
    () => (firebaseUser ? mapFirebaseUserToProfile(firebaseUser) : null),
    [firebaseUser]
  );

  const users = useMemo(() => {
    if (!googleProfile) return dbUsers;
    const withoutDup = dbUsers.filter((u) => u.id !== googleProfile.id);
    return [googleProfile, ...withoutDup];
  }, [dbUsers, googleProfile]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  // Firebase Google Auth state listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthReady(true);

      if (user) {
        const profile = mapFirebaseUserToProfile(user);
        try {
          await db.users.put(profile);
          await setActiveUserId(profile.id);
          setActiveUserIdState(profile.id);
          setDbUsers((prev) => [profile, ...prev.filter((u) => u.id !== profile.id)]);
        } catch {
          // ignore IndexedDB write issues if DB still initializing
        }
        // Best-effort split profile sync to Firestore (rules enforce verified email + owner-only)
        void syncGoogleUserProfile(user).catch((err) => {
          console.error('Could not sync Google profile to Firestore:', err);
        });
      }
    });
    return unsubscribe;
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const refreshData = useCallback(async () => {
    const [storedUsers, dbItems, dbMatches, dbClaims, dbNotifications, uid] = await Promise.all([
      db.users.toArray(),
      db.items.toArray(),
      db.matches.toArray(),
      db.claims.toArray(),
      db.notifications.toArray(),
      getActiveUserId(),
    ]);

    dbItems.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    dbMatches.sort((a, b) => b.similarityScore - a.similarityScore);
    dbClaims.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    dbNotifications.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    setDbUsers(storedUsers.length > 0 ? storedUsers : DEMO_USERS);
    setActiveUserIdState(uid);
    setItems(dbItems);
    setMatches(dbMatches);
    setClaims(dbClaims);
    setAllNotifications(dbNotifications);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        await ensureSeeded();
        if (!active) return;
        await refreshData();
      } finally {
        if (active) setReady(true);
      }
      const status = await fetchAiStatus();
      if (active) setAiStatus(status);
    })();
    return () => {
      active = false;
    };
  }, [refreshData]);

  const signInWithGoogle = useCallback(async (): Promise<{ ok: boolean; error?: string; code?: string }> => {
    setAuthLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider, popupResolver);
      const profile = mapFirebaseUserToProfile(cred.user);
      await db.users.put(profile);
      await setActiveUserId(profile.id);
      setActiveUserIdState(profile.id);
      setDbUsers((prev) => [profile, ...prev.filter((u) => u.id !== profile.id)]);
      return { ok: true };
    } catch (err) {
      const { code, message } = friendlyAuthError(err);
      // Chrome / embedded iframes sometimes emit popup-closed-by-user right after auth completes.
      if (code === 'auth/popup-closed-by-user') {
        await new Promise((resolve) => setTimeout(resolve, 600));
        if (auth.currentUser) {
          const profile = mapFirebaseUserToProfile(auth.currentUser);
          await db.users.put(profile);
          await setActiveUserId(profile.id);
          setActiveUserIdState(profile.id);
          setDbUsers((prev) => [profile, ...prev.filter((u) => u.id !== profile.id)]);
          return { ok: true };
        }
      }
      return { ok: false, error: message, code };
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const signOutGoogle = useCallback(async () => {
    setAuthLoading(true);
    try {
      await signOut(auth);
      await setActiveUserId(DEMO_USERS[0].id);
      setActiveUserIdState(DEMO_USERS[0].id);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const recalculateAndRefresh = useCallback(async () => {
    const next = await recalculateAllMatches();
    await refreshData();
    return next;
  }, [refreshData]);

  const switchUser = useCallback(async (userId: string) => {
    await setActiveUserId(userId);
    setActiveUserIdState(userId);
  }, []);

  const resetDemo = useCallback(async () => {
    await resetDemoDatabase();
    if (firebaseUser) {
      const profile = mapFirebaseUserToProfile(firebaseUser);
      await db.users.put(profile);
      await setActiveUserId(profile.id);
    }
    await refreshData();
  }, [firebaseUser, refreshData]);

  const markNotificationRead = useCallback(async (id: string) => {
    await db.notifications.update(id, { read: true });
    setAllNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  }, []);

  const markAllNotificationsRead = useCallback(async () => {
    const unreadIds = allNotifications
      .filter((n) => n.userId === activeUserId && !n.read)
      .map((n) => n.id);
    if (unreadIds.length === 0) return;
    await db.notifications.bulkUpdate(unreadIds.map((id) => ({ key: id, changes: { read: true } })));
    setAllNotifications((prev) =>
      prev.map((n) => (n.userId === activeUserId ? { ...n, read: true } : n))
    );
  }, [allNotifications, activeUserId]);

  const dismissMatch = useCallback(async (matchId: string) => {
    await db.matches.update(matchId, { dismissed: true });
    setMatches((prev) => prev.map((m) => (m.id === matchId ? { ...m, dismissed: true } : m)));
  }, []);

  const addNotification = useCallback(
    async (payload: Omit<AppNotification, 'id' | 'createdAt' | 'read'>) => {
      const record: AppNotification = {
        ...payload,
        id: `ntf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        read: false,
        createdAt: new Date().toISOString(),
      };
      await db.notifications.put(record);
      setAllNotifications((prev) => [record, ...prev]);
    },
    []
  );

  const activeUser = useMemo(
    () => users.find((u) => u.id === activeUserId) || googleProfile || users[0] || DEMO_USERS[0],
    [users, activeUserId, googleProfile]
  );

  const notifications = useMemo(
    () => allNotifications.filter((n) => n.userId === activeUser.id),
    [allNotifications, activeUser.id]
  );

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const getUserById = useCallback(
    (id: string) => users.find((u) => u.id === id),
    [users]
  );

  const getItemById = useCallback(
    (id: string) => items.find((i) => i.id === id),
    [items]
  );

  const value = useMemo<AppContextValue>(
    () => ({
      ready,
      authReady,
      authLoading,
      firebaseUser,
      googleProfile,
      signInWithGoogle,
      signOutGoogle,
      theme,
      toggleTheme,
      aiStatus,
      users,
      activeUser,
      switchUser,
      items,
      matches,
      claims,
      notifications,
      unreadCount,
      refreshData,
      recalculateAndRefresh,
      resetDemo,
      markNotificationRead,
      markAllNotificationsRead,
      dismissMatch,
      addNotification,
      getUserById,
      getItemById,
    }),
    [
      ready,
      authReady,
      authLoading,
      firebaseUser,
      googleProfile,
      signInWithGoogle,
      signOutGoogle,
      theme,
      toggleTheme,
      aiStatus,
      users,
      activeUser,
      switchUser,
      items,
      matches,
      claims,
      notifications,
      unreadCount,
      refreshData,
      recalculateAndRefresh,
      resetDemo,
      markNotificationRead,
      markAllNotificationsRead,
      dismissMatch,
      addNotification,
      getUserById,
      getItemById,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
