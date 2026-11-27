import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ApiError } from '../lib/api';
import { loginSchema } from '../lib/validation';

const DEMO_ACCOUNTS = [
  {
    role: 'Student',
    name: 'Aarav Sharma (CS2024-108)',
    email: 'student@campus.com',
    pass: 'Student@123',
  },
  {
    role: 'Staff',
    name: 'Priya Nair (Library Desk)',
    email: 'staff@campus.com',
    pass: 'Staff@123',
  },
  {
    role: 'Admin',
    name: 'Dr. Arvind Mehta (Campus Admin)',
    email: 'admin@campus.com',
    pass: 'Admin@123',
  },
];

export function LoginPage() {
  const { login } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const nextPath = searchParams.get('next');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Enter your email and password.');
      return;
    }

    setSubmitting(true);
    try {
      const signedInUser = await login(parsed.data.email, parsed.data.password);
      notify(`Welcome back, ${signedInUser.name}.`, 'success');
      if (nextPath && nextPath.startsWith('/')) {
        navigate(nextPath, { replace: true });
      } else {
        navigate(signedInUser.role === 'ADMIN' ? '/admin' : '/dashboard', {
          replace: true,
        });
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid gap-8 lg:grid-cols-12 items-start">
        {/* Login Form */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 lg:col-span-7">
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Sign in to Campus Lost &amp; Found
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Access your lost and found reports, submit claims, and track verification updates.
          </p>

          {error && (
            <div
              role="alert"
              className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
            <div>
              <label htmlFor="login-email" className="block text-sm font-medium text-slate-900">
                Campus Email
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@campus.com"
                className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-800/15"
                required
              />
            </div>

            <div>
              <label htmlFor="login-password" className="block text-sm font-medium text-slate-900">
                Password
              </label>
              <input
                id="login-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-800/15"
                required
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-900 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              <span>Sign In</span>
            </button>
          </form>

          <p className="mt-6 border-t border-slate-200 pt-5 text-sm text-slate-600">
            New to campus?{' '}
            <Link to="/register" className="font-semibold text-blue-800 hover:underline">
              Create a Student or Staff account
            </Link>
          </p>
        </section>

        {/* Demo Accounts Panel */}
        <aside className="rounded-xl border border-slate-200 bg-slate-50 p-6 lg:col-span-5">
          <h2 className="font-display text-lg font-bold text-slate-900">
            Demo Accounts
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            Seeded demonstration credentials for project evaluation only. Click any account to populate the login form.
          </p>

          <div className="mt-4 space-y-3">
            {DEMO_ACCOUNTS.map((acct) => (
              <div
                key={acct.email}
                className="rounded-lg border border-slate-200 bg-white p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-blue-800">{acct.role}</p>
                    <p className="text-sm font-medium text-slate-900">{acct.name}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setEmail(acct.email);
                      setPassword(acct.pass);
                      setError(null);
                    }}
                    className="rounded-md border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 cursor-pointer whitespace-nowrap"
                  >
                    Use {acct.role}
                  </button>
                </div>
                <div className="mt-2 border-t border-slate-100 pt-2 font-mono text-xs text-slate-600">
                  <p>Email: {acct.email}</p>
                  <p>Password: {acct.pass}</p>
                </div>
              </div>
            ))}
          </div>

          <p className="mt-4 text-xs text-slate-500">
            Need a step-by-step evaluation script?{' '}
            <Link to="/demo-guide" className="font-semibold text-blue-800 hover:underline">
              Open Demo Guide →
            </Link>
          </p>
        </aside>
      </div>
    </main>
  );
}
