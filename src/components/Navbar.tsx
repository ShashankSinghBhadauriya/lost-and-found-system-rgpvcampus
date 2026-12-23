import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Bell,
  Check,
  ChevronDown,
  LogOut,
  Menu,
  Moon,
  Plus,
  RotateCcw,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { APP_NAME, CAMPUS_NAME } from '../lib/constants';
import { ConfirmDialog } from './ConfirmDialog';
import { GoogleMark } from './GoogleSignInButton';

const NAV_LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/explore', label: 'Explore' },
  { to: '/matches', label: 'AI Matches' },
  { to: '/report-lost', label: 'Report Lost' },
  { to: '/report-found', label: 'Report Found' },
  { to: '/activity', label: 'My Activity' },
];

export function Navbar() {
  const {
    theme,
    toggleTheme,
    users,
    activeUser,
    switchUser,
    notifications,
    unreadCount,
    markNotificationRead,
    markAllNotificationsRead,
    resetDemo,
    aiStatus,
    googleProfile,
    authLoading,
    signInWithGoogle,
    signOutGoogle,
  } = useApp();
  const { notify } = useToast();
  const navigate = useNavigate();

  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [resetting, setResetting] = useState(false);

  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setNotifOpen(false);
        setProfileOpen(false);
        setMobileOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  const handleSwitchUser = async (userId: string, name: string) => {
    await switchUser(userId);
    setProfileOpen(false);
    setMobileOpen(false);
    notify(`Switched demo profile to ${name}`, 'info');
  };

  const handleResetConfirm = async () => {
    setResetting(true);
    try {
      await resetDemo();
      setResetConfirmOpen(false);
      setProfileOpen(false);
      setMobileOpen(false);
      notify('Demo data reset to the default 29 UIT RGPV Bhopal reports.', 'success');
      navigate('/');
    } finally {
      setResetting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    const res = await signInWithGoogle();
    if (res.ok) {
      setProfileOpen(false);
      setMobileOpen(false);
      notify('Signed in with Google!', 'success');
    } else if (res.error) {
      notify(res.error, 'error');
    }
  };

  const handleGoogleSignOut = async () => {
    await signOutGoogle();
    setProfileOpen(false);
    setMobileOpen(false);
    notify('Signed out of Google account.', 'info');
  };

  const aiModeLabel =
    aiStatus.geminiConfigured && aiStatus.groqConfigured
      ? 'Live Gemini + Groq AI'
      : aiStatus.geminiConfigured || aiStatus.groqConfigured
        ? 'Partial Live AI + Offline Fallback'
        : 'Offline Demo Mode';

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-200/80 dark:border-slate-800/90 bg-white/90 dark:bg-slate-950/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2.5 shrink-0 focus-visible:outline-2 focus-visible:outline-[#4F46E5] rounded-lg">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#4F46E5] to-[#7C3AED] text-white shadow-sm">
              <Sparkles className="h-4.5 w-4.5" aria-hidden="true" />
            </div>
            <div className="flex flex-col leading-none">
              <span className="text-[15px] font-bold tracking-tight text-[#0F172A] dark:text-white">
                {APP_NAME}
              </span>
              <span className="mt-0.5 text-[10px] font-medium text-slate-500 dark:text-slate-400">
                {CAMPUS_NAME}
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-1">
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={({ isActive }) =>
                  `rounded-xl px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors ${
                    isActive
                      ? 'bg-[#EDE9FE] text-[#4F46E5] dark:bg-indigo-950/80 dark:text-indigo-300'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-[#0F172A] dark:text-slate-300 dark:hover:bg-slate-900 dark:hover:text-white'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-2">
            {/* Theme toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200/80 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Notifications popover */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setProfileOpen(false);
                }}
                aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
                aria-expanded={notifOpen}
                className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200/80 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4.5 min-w-[18px] items-center justify-center rounded-full bg-[#F97316] px-1 font-mono text-[10px] font-semibold tabular-nums text-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl z-50">
                  <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 px-4 py-3">
                    <div>
                      <h3 className="text-sm font-semibold text-[#0F172A] dark:text-white">
                        Notifications
                      </h3>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        For {activeUser.name}
                      </p>
                    </div>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllNotificationsRead}
                        className="text-xs font-medium text-[#4F46E5] dark:text-indigo-400 hover:underline"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                    {notifications.length === 0 ? (
                      <p className="px-4 py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                        No notifications for this student profile yet.
                      </p>
                    ) : (
                      notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={async () => {
                            await markNotificationRead(n.id);
                            setNotifOpen(false);
                            navigate(n.link);
                          }}
                          className={`w-full px-4 py-3 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/70 ${
                            n.read ? 'opacity-70' : 'bg-indigo-50/40 dark:bg-indigo-950/20'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-xs font-semibold text-[#0F172A] dark:text-white">
                              {n.title}
                            </span>
                            {!n.read && (
                              <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#4F46E5]" />
                            )}
                          </div>
                          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                            {n.message}
                          </p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Quick Google Sign-In button when signed out */}
            {!googleProfile && (
              <Link
                to="/login"
                className="hidden sm:inline-flex h-9 items-center gap-2 rounded-xl border border-slate-200/90 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs font-semibold text-[#0F172A] dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                <GoogleMark className="h-3.5 w-3.5" />
                <span>Sign in</span>
              </Link>
            )}

            {/* Profile Switcher Dropdown */}
            <div className="relative hidden sm:block" ref={profileRef}>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((o) => !o);
                  setNotifOpen(false);
                }}
                aria-expanded={profileOpen}
                aria-label="Student profile menu"
                className="flex items-center gap-2 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 py-1 pl-1.5 pr-2.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                {activeUser.photoUrl ? (
                  <img
                    src={activeUser.photoUrl}
                    alt={activeUser.name}
                    referrerPolicy="no-referrer"
                    className="h-7 w-7 rounded-lg object-cover"
                  />
                ) : (
                  <span
                    className="flex h-7 w-7 items-center justify-center rounded-lg text-[11px] font-bold text-white"
                    style={{ backgroundColor: activeUser.avatarColor }}
                  >
                    {activeUser.initials}
                  </span>
                )}
                <span className="hidden md:block text-xs font-semibold text-[#0F172A] dark:text-white max-w-[110px] truncate">
                  {activeUser.name}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-72 overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl z-50">
                  <div className="border-b border-slate-100 dark:border-slate-800 px-4 py-3">
                    <p className="text-xs font-semibold text-[#0F172A] dark:text-white">
                      {activeUser.name}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {activeUser.isGoogleAccount
                        ? activeUser.email
                        : `${activeUser.enrollmentNo} · ${activeUser.semester}`}
                    </p>
                    <p className="mt-1.5 text-[11px] font-medium text-[#4F46E5] dark:text-indigo-400">
                      AI Engine: {aiModeLabel}
                    </p>
                  </div>

                  {!googleProfile && (
                    <div className="border-b border-slate-100 dark:border-slate-800 p-2">
                      <button
                        type="button"
                        disabled={authLoading}
                        onClick={handleGoogleSignIn}
                        className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs font-semibold text-[#0F172A] dark:text-white hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-60"
                      >
                        <GoogleMark className="h-4 w-4" />
                        <span>{authLoading ? 'Signing in…' : 'Sign in with Google'}</span>
                      </button>
                    </div>
                  )}

                  <div className="p-2">
                    <p className="px-2 pb-1 pt-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Switch Demo Student
                    </p>
                    {users.map((u) => {
                      const isCurrent = u.id === activeUser.id;
                      return (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() => handleSwitchUser(u.id, u.name)}
                          className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs transition-colors ${
                            isCurrent
                              ? 'bg-[#EDE9FE]/80 text-[#4F46E5] dark:bg-indigo-950/70 dark:text-indigo-300'
                              : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          <span
                            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[10px] font-bold text-white"
                            style={{ backgroundColor: u.avatarColor }}
                          >
                            {u.initials}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-semibold">{u.name}</p>
                            <p className="truncate text-[10px] opacity-75">{u.branch}</p>
                          </div>
                          {isCurrent && <Check className="h-3.5 w-3.5 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>

                  <div className="border-t border-slate-100 dark:border-slate-800 p-2 space-y-1">
                    <Link
                      to="/report-found"
                      onClick={() => setProfileOpen(false)}
                      className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Plus className="h-3.5 w-3.5 text-[#10B981]" />
                      Report Found Item
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        setResetConfirmOpen(true);
                      }}
                      className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Reset Demo Data
                    </button>
                    {googleProfile && (
                      <button
                        type="button"
                        disabled={authLoading}
                        onClick={handleGoogleSignOut}
                        className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-60"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        Sign out of Google
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Mobile menu button */}
            <button
              type="button"
              onClick={() => setMobileOpen((o) => !o)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileOpen}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200/80 dark:border-slate-800 text-slate-700 dark:text-slate-200 lg:hidden"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile drawer */}
        {mobileOpen && (
          <div className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-4 py-4 lg:hidden">
            <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
              {NAV_LINKS.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={link.end}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `rounded-xl px-3 py-2.5 text-sm font-medium ${
                      isActive
                        ? 'bg-[#EDE9FE] text-[#4F46E5] dark:bg-indigo-950 dark:text-indigo-300'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900'
                    }`
                  }
                >
                  {link.label}
                </NavLink>
              ))}
            </nav>

            <div className="mt-4 border-t border-slate-100 dark:border-slate-800 pt-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Active Demo Student
              </p>
              <div className="mt-2 space-y-1">
                {users.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => handleSwitchUser(u.id, u.name)}
                    className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs ${
                      u.id === activeUser.id
                        ? 'bg-[#EDE9FE] text-[#4F46E5] dark:bg-indigo-950 dark:text-indigo-300 font-semibold'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900'
                    }`}
                  >
                    <span
                      className="flex h-6 w-6 items-center justify-center rounded-md text-[10px] font-bold text-white"
                      style={{ backgroundColor: u.avatarColor }}
                    >
                      {u.initials}
                    </span>
                    <span className="flex-1 text-left">{u.name}</span>
                    {u.id === activeUser.id && <Check className="h-3.5 w-3.5" />}
                  </button>
                ))}
              </div>
              <div className="mt-3 space-y-2">
                {!googleProfile ? (
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-[#0F172A] dark:text-white"
                  >
                    <GoogleMark className="h-4 w-4" />
                    Sign in with Google
                  </Link>
                ) : (
                  <button
                    type="button"
                    disabled={authLoading}
                    onClick={handleGoogleSignOut}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign out of Google
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    setResetConfirmOpen(true);
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-200 dark:border-rose-900/60 px-3 py-2 text-xs font-medium text-rose-600 dark:text-rose-400"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset Demo Data
                </button>
              </div>
            </div>
          </div>
        )}
      </header>

      <ConfirmDialog
        open={resetConfirmOpen}
        title="Reset Demo Data?"
        description="This will erase any reports, claims, or custom uploads stored in your browser and restore the 29 original UIT RGPV Bhopal sample items."
        confirmLabel="Reset Demo"
        destructive
        busy={resetting}
        onConfirm={handleResetConfirm}
        onCancel={() => setResetConfirmOpen(false)}
      />
    </>
  );
}
