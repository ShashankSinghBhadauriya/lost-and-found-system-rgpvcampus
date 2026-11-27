import React from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requireAdmin?: boolean;
}

export function ProtectedRoute({
  children,
  requireAdmin = false,
}: ProtectedRouteProps) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-20 text-center">
        <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-slate-300 border-t-blue-800" />
        <p className="mt-3 text-sm text-slate-600">Verifying campus session…</p>
      </div>
    );
  }

  if (!user) {
    return (
      <Navigate
        to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`}
        replace
      />
    );
  }

  if (requireAdmin && user.role !== 'ADMIN') {
    return (
      <main className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="rounded-xl border border-slate-200 bg-white p-8">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-700">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </div>
          <p className="mt-4 font-mono text-xs font-medium text-red-700">403 · UNAUTHORIZED</p>
          <h1 className="mt-1 font-display text-2xl font-bold text-slate-900">
            Administrator Access Required
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Your account ({user.role}) does not have permission to view the campus administration console. All admin actions are protected on both the server and client.
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <Link
              to="/dashboard"
              className="rounded-lg bg-blue-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-900 transition-colors"
            >
              Go to Dashboard
            </Link>
            <Link
              to="/"
              className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return <>{children}</>;
}
