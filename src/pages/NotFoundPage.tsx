import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export function NotFoundPage() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
      <p className="font-mono text-sm font-semibold text-[#4F46E5] dark:text-indigo-400">404</p>
      <h1 className="mt-2 text-2xl font-extrabold text-[#0F172A] dark:text-white">
        Page not found
      </h1>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
        The link you opened does not exist in CampusFind AI.
      </p>
      <Link
        to="/"
        className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#4F46E5] px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Home Dashboard
      </Link>
    </div>
  );
}
