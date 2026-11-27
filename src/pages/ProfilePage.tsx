import React, { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { apiFetch, ApiError, formatShortDate } from '../lib/api';
import { profileUpdateSchema } from '../lib/validation';

export function ProfilePage() {
  const { user, refreshSession } = useAuth();
  const { notify } = useToast();

  const [name, setName] = useState(user?.name ?? '');
  const [department, setDepartment] = useState(user?.department ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!user) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsed = profileUpdateSchema.safeParse({ name, department, phone });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Check your profile fields.');
      return;
    }

    setSaving(true);
    try {
      await apiFetch('/api/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify(parsed.data),
      });
      await refreshSession();
      notify('Profile updated.', 'success');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="border-b border-slate-200 pb-5">
        <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900">
          Campus Profile
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Manage your campus directory details. Your email and phone number are never shown publicly on lost or found listings.
        </p>
      </div>

      <div className="mt-6 rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <dl className="grid grid-cols-2 gap-4 border-b border-slate-200 pb-6 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-xs text-slate-500">Campus Email</dt>
            <dd className="mt-0.5 font-medium text-slate-900">{user.email}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">College ID</dt>
            <dd className="mt-0.5 font-mono font-medium text-slate-900">
              {user.collegeId}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Role &amp; Joined</dt>
            <dd className="mt-0.5 font-medium text-slate-900">
              {user.role} · {formatShortDate(user.createdAt)}
            </dd>
          </div>
        </dl>

        {error && (
          <div
            role="alert"
            className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div>
            <label htmlFor="prof-name" className="block text-sm font-medium text-slate-900">
              Full Name
            </label>
            <input
              id="prof-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-800 focus:outline-none"
              required
            />
          </div>

          <div>
            <label htmlFor="prof-dept" className="block text-sm font-medium text-slate-900">
              Department
            </label>
            <input
              id="prof-dept"
              type="text"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-800 focus:outline-none"
              required
            />
          </div>

          <div>
            <label htmlFor="prof-phone" className="block text-sm font-medium text-slate-900">
              Phone Number <span className="text-xs font-normal text-slate-500">(private — used only by Student Affairs)</span>
            </label>
            <input
              id="prof-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98100 00000"
              className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-800 focus:outline-none"
            />
          </div>

          <div className="flex justify-end border-t border-slate-200 pt-5">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-900 disabled:opacity-60 cursor-pointer"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              <span>Save Profile</span>
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
