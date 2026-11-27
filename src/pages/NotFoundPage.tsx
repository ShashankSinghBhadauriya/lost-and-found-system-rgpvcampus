import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <main className="mx-auto max-w-xl px-4 py-24 text-center">
      <p className="font-mono text-xs font-semibold text-blue-800">404 · PAGE NOT FOUND</p>
      <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900">
        We couldn’t find that page
      </h1>
      <p className="mt-2 text-sm text-slate-600">
        The link may be outdated or the item report you are looking for may have been moved.
      </p>
      <div className="mt-6 flex items-center justify-center gap-3">
        <Link
          to="/"
          className="rounded-lg bg-blue-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-900"
        >
          Back to Home
        </Link>
        <Link
          to="/found"
          className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Browse Found Items
        </Link>
      </div>
    </main>
  );
}
