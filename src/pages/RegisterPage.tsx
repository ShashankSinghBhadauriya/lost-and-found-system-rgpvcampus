import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ApiError } from '../lib/api';
import { registerSchema } from '../lib/validation';

export function RegisterPage() {
  const { register } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [collegeId, setCollegeId] = useState('');
  const [role, setRole] = useState<'STUDENT' | 'STAFF'>('STUDENT');
  const [department, setDepartment] = useState('Computer Science & Engineering');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});
    setFormError(null);

    const payload = {
      name,
      email,
      collegeId,
      role,
      department,
      password,
      confirmPassword,
    };

    const parsed = registerSchema.safeParse(payload);
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] || 'form');
        if (!errs[key]) errs[key] = issue.message;
      }
      setFieldErrors(errs);
      setFormError('Please correct the highlighted fields below.');
      return;
    }

    setSubmitting(true);
    try {
      await register(payload);
      notify('Account created! Welcome to Campus Lost & Found.', 'success');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.fieldErrors) setFieldErrors(err.fieldErrors);
        setFormError(err.message);
      } else {
        setFormError('Registration failed. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
          Create Your Campus Account
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Register as a Student or College Staff member to report items, claim belongings, and receive real-time notifications.
        </p>

        {formError && (
          <div
            role="alert"
            className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            {formError}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="reg-name" className="block text-sm font-medium text-slate-900">
                Full Name *
              </label>
              <input
                id="reg-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Riya Deshmukh"
                className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-800 focus:outline-none"
                required
              />
              {fieldErrors.name && (
                <p className="mt-1 text-xs text-red-700">{fieldErrors.name}</p>
              )}
            </div>

            <div>
              <label htmlFor="reg-email" className="block text-sm font-medium text-slate-900">
                Campus Email *
              </label>
              <input
                id="reg-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@campus.com"
                className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-800 focus:outline-none"
                required
              />
              {fieldErrors.email && (
                <p className="mt-1 text-xs text-red-700">{fieldErrors.email}</p>
              )}
            </div>

            <div>
              <label htmlFor="reg-collegeId" className="block text-sm font-medium text-slate-900">
                College ID / Enrollment Number *
              </label>
              <input
                id="reg-collegeId"
                type="text"
                value={collegeId}
                onChange={(e) => setCollegeId(e.target.value)}
                placeholder="e.g., CS2025-142 or STF-409"
                className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 focus:border-blue-800 focus:outline-none"
                required
              />
              {fieldErrors.collegeId && (
                <p className="mt-1 text-xs text-red-700">{fieldErrors.collegeId}</p>
              )}
            </div>

            <div>
              <label htmlFor="reg-role" className="block text-sm font-medium text-slate-900">
                Campus Role *
              </label>
              <select
                id="reg-role"
                value={role}
                onChange={(e) => setRole(e.target.value as 'STUDENT' | 'STAFF')}
                className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-800 focus:outline-none"
              >
                <option value="STUDENT">Student</option>
                <option value="STAFF">College Staff</option>
              </select>
              <p className="mt-1 text-xs text-slate-500">
                Administrator accounts are provisioned strictly by the university.
              </p>
            </div>

            <div>
              <label htmlFor="reg-department" className="block text-sm font-medium text-slate-900">
                Department *
              </label>
              <input
                id="reg-department"
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="e.g., Mechanical Engineering"
                className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-800 focus:outline-none"
                required
              />
              {fieldErrors.department && (
                <p className="mt-1 text-xs text-red-700">{fieldErrors.department}</p>
              )}
            </div>

            <div>
              <label htmlFor="reg-password" className="block text-sm font-medium text-slate-900">
                Password *
              </label>
              <input
                id="reg-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 8 chars, upper, lower, number"
                className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-800 focus:outline-none"
                required
              />
              {fieldErrors.password && (
                <p className="mt-1 text-xs text-red-700">{fieldErrors.password}</p>
              )}
            </div>

            <div>
              <label htmlFor="reg-confirm" className="block text-sm font-medium text-slate-900">
                Confirm Password *
              </label>
              <input
                id="reg-confirm"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-800 focus:outline-none"
                required
              />
              {fieldErrors.confirmPassword && (
                <p className="mt-1 text-xs text-red-700">{fieldErrors.confirmPassword}</p>
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-900 disabled:opacity-60 transition-colors cursor-pointer"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            <span>Create Account</span>
          </button>
        </form>

        <p className="mt-6 border-t border-slate-200 pt-5 text-sm text-slate-600">
          Already have a campus account?{' '}
          <Link to="/login" className="font-semibold text-blue-800 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
