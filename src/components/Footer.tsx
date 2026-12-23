import { Link } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { APP_NAME, APP_TAGLINE, CAMPUS_NAME } from '../lib/constants';

export function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-950">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-[#4F46E5] to-[#7C3AED] text-white">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              </div>
              <span className="text-sm font-bold tracking-tight text-[#0F172A] dark:text-white">
                {APP_NAME}
              </span>
            </div>
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
              {APP_TAGLINE} · Academic Demonstration for {CAMPUS_NAME}
            </p>
          </div>

          <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-5 text-xs font-medium text-slate-600 dark:text-slate-400">
            <Link to="/explore" className="hover:text-[#4F46E5] dark:hover:text-indigo-400">
              Explore Items
            </Link>
            <Link to="/matches" className="hover:text-[#4F46E5] dark:hover:text-indigo-400">
              AI Matches
            </Link>
            <Link to="/report-lost" className="hover:text-[#4F46E5] dark:hover:text-indigo-400">
              Report Lost
            </Link>
            <Link to="/report-found" className="hover:text-[#4F46E5] dark:hover:text-indigo-400">
              Report Found
            </Link>
            <Link to="/activity" className="hover:text-[#4F46E5] dark:hover:text-indigo-400">
              My Activity
            </Link>
          </nav>
        </div>

        <div className="mt-6 border-t border-slate-100 dark:border-slate-800/80 pt-4 text-[11px] text-slate-500 dark:text-slate-500 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <span>
            Demo data and uploaded photographs are stored locally in your browser via IndexedDB.
          </span>
          <span>Fictional student profiles &amp; sample reports for classroom demonstration.</span>
        </div>
      </div>
    </footer>
  );
}
