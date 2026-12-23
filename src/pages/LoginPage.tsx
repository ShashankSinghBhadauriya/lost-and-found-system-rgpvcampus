import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, ShieldCheck, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { APP_NAME, APP_TAGLINE, CAMPUS_NAME, HERO_ILLUSTRATION } from '../lib/constants';
import { GoogleSignInButton } from '../components/GoogleSignInButton';

export function LoginPage() {
  const { googleProfile, authLoading, signInWithGoogle, signOutGoogle } = useApp();
  const { notify } = useToast();
  const navigate = useNavigate();
  const [errorMsg, setErrorMsg] = useState('');
  const [errorCode, setErrorCode] = useState('');
  const inIframe = typeof window !== 'undefined' && window.self !== window.top;

  const handleGoogleSignIn = async () => {
    setErrorMsg('');
    setErrorCode('');
    const result = await signInWithGoogle();
    if (result.ok) {
      notify('Signed in with Google successfully!', 'success');
      navigate('/');
    } else if (result.error) {
      setErrorMsg(result.error);
      setErrorCode(result.code || '');
    }
  };

  const handleSignOut = async () => {
    await signOutGoogle();
    notify('Signed out of Google account.', 'info');
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="grid overflow-hidden rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm lg:grid-cols-12">
        {/* Left: Google Sign-In Panel */}
        <div className="flex flex-col justify-center p-8 sm:p-12 lg:col-span-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#4F46E5] to-[#7C3AED] text-white shadow-sm">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-base font-bold tracking-tight text-[#0F172A] dark:text-white leading-none">
                {APP_NAME}
              </p>
              <p className="mt-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {CAMPUS_NAME}
              </p>
            </div>
          </div>

          {googleProfile ? (
            <div className="mt-8 space-y-5">
              <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/60 dark:bg-emerald-950/25 p-4">
                {googleProfile.photoUrl ? (
                  <img
                    src={googleProfile.photoUrl}
                    alt={googleProfile.name}
                    referrerPolicy="no-referrer"
                    className="h-12 w-12 rounded-full object-cover ring-2 ring-white dark:ring-slate-800"
                  />
                ) : (
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#4F46E5] text-sm font-bold text-white">
                    {googleProfile.initials}
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 text-sm font-bold text-[#0F172A] dark:text-white truncate">
                    {googleProfile.name}
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#10B981]" />
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400 truncate">
                    {googleProfile.email}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <Link
                  to="/"
                  className="inline-flex flex-1 items-center justify-center rounded-xl bg-[#4F46E5] px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                  Go to Dashboard
                </Link>
                <button
                  type="button"
                  disabled={authLoading}
                  onClick={handleSignOut}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 px-5 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-60"
                >
                  Sign Out
                </button>
              </div>
            </div>
          ) : (
            <>
              <h1 className="mt-7 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0F172A] dark:text-white">
                Sign in with Google
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                Use your Google account to tag your lost and found reports, submit ownership claims, and track recoveries under your verified identity.
              </p>

              <div className="mt-7 space-y-3">
                <GoogleSignInButton
                  onClick={handleGoogleSignIn}
                  loading={authLoading}
                  className="w-full"
                />

                {errorMsg && (
                  <div
                    role="alert"
                    className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 px-3.5 py-3 text-xs text-rose-700 dark:text-rose-300 space-y-2"
                  >
                    <p className="font-medium leading-relaxed">{errorMsg}</p>
                    {inIframe && (errorCode === 'auth/popup-closed-by-user' || errorCode === 'auth/popup-blocked') && (
                      <a
                        href={window.location.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center font-semibold text-[#4F46E5] dark:text-indigo-300 underline underline-offset-2"
                      >
                        Open CampusFind AI in a new tab to sign in
                      </a>
                    )}
                  </div>
                )}
              </div>

              <div className="mt-6 flex items-start gap-2.5 rounded-xl bg-[#EDE9FE]/55 dark:bg-indigo-950/40 p-3.5 text-xs text-slate-700 dark:text-slate-300">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#4F46E5] dark:text-indigo-400" />
                <span>
                  Secured via Firebase Google Authentication. Your email is stored privately and never exposed to other users.
                </span>
              </div>

              <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                <Link
                  to="/"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-[#4F46E5] dark:hover:text-indigo-400"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Continue in Demo Mode
                </Link>
              </div>
            </>
          )}
        </div>

        {/* Right: CampusFind Visual Panel */}
        <div className="hidden lg:flex lg:col-span-6 flex-col justify-between bg-gradient-to-br from-[#EDE9FE]/80 via-indigo-50/70 to-white dark:from-indigo-950/70 dark:via-slate-900 dark:to-slate-900 p-10">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#4F46E5] dark:text-indigo-300">
              {CAMPUS_NAME}
            </p>
            <h2 className="mt-2 text-2xl font-bold leading-snug text-[#0F172A] dark:text-white">
              {APP_TAGLINE}
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              Natural language search in English or Hinglish, similarity scoring across six attributes, and private ownership verification.
            </p>
          </div>

          <div className="mt-8 overflow-hidden rounded-2xl border border-indigo-100 dark:border-indigo-900/60 bg-white dark:bg-slate-950 shadow-md aspect-[16/10]">
            <img
              src={HERO_ILLUSTRATION}
              alt="Floating campus belongings"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
