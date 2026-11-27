import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="mt-20 border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <p className="font-display text-lg font-bold tracking-tight text-slate-900">
              Campus Lost &amp; Found
            </p>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-600">
              Centralized campus property recovery desk for students, faculty, and staff. Report lost belongings, log found items, verify ownership claims, and coordinate safe handovers across all university buildings.
            </p>
            <p className="mt-4 text-xs text-slate-500">
              Student Affairs &amp; Campus Security Desk · Mon–Sat, 8:30 AM – 6:30 PM · Main Administration Block, Ground Floor
            </p>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-slate-900">Browse &amp; Report</h2>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>
                <Link to="/lost" className="hover:text-slate-900 transition-colors">
                  Lost Items Directory
                </Link>
              </li>
              <li>
                <Link to="/found" className="hover:text-slate-900 transition-colors">
                  Found Items Directory
                </Link>
              </li>
              <li>
                <Link to="/report/lost" className="hover:text-slate-900 transition-colors">
                  Report a Lost Item
                </Link>
              </li>
              <li>
                <Link to="/report/found" className="hover:text-slate-900 transition-colors">
                  Report a Found Item
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-slate-900">Platform</h2>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>
                <Link to="/dashboard" className="hover:text-slate-900 transition-colors">
                  User Dashboard
                </Link>
              </li>
              <li>
                <Link to="/demo-guide" className="hover:text-slate-900 transition-colors">
                  Evaluation Demo Guide
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-slate-900 transition-colors">
                  Sign In / Demo Accounts
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-slate-900 transition-colors">
                  Create Campus Account
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-slate-200 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center">
          <p>&copy; {new Date().getFullYear()} Campus Lost &amp; Found System. Built for University Operations.</p>
          <p>Always verify ownership with a valid College ID during item pickup.</p>
        </div>
      </div>
    </footer>
  );
}
