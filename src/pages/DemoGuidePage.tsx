import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export function DemoGuidePage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="border-b border-slate-200 pb-6">
        <p className="text-xs font-semibold text-blue-800">
          College Project Evaluation Walkthrough
        </p>
        <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-slate-900">
          Campus Lost &amp; Found Demo Guide
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
          Use this end-to-end demonstration checklist to test authentication, database-backed search, item reporting, claim verification, notifications, and role-based administration.
        </p>
      </div>

      {/* Seeded Accounts Reference */}
      <section className="mt-8 rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="font-display text-lg font-bold text-slate-900">
          Seeded Demo Accounts (DEMO Credentials Only)
        </h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-2.5">Role</th>
                <th className="px-4 py-2.5">Name</th>
                <th className="px-4 py-2.5">Email</th>
                <th className="px-4 py-2.5">Password</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 font-mono text-xs">
              <tr>
                <td className="px-4 py-3 font-sans font-semibold text-blue-800">STUDENT</td>
                <td className="px-4 py-3 font-sans text-slate-900">Aarav Sharma (CS2024-108)</td>
                <td className="px-4 py-3">student@campus.com</td>
                <td className="px-4 py-3">Student@123</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-sans font-semibold text-emerald-700">STAFF</td>
                <td className="px-4 py-3 font-sans text-slate-900">Priya Nair (Central Library)</td>
                <td className="px-4 py-3">staff@campus.com</td>
                <td className="px-4 py-3">Staff@123</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-sans font-semibold text-slate-900">ADMIN</td>
                <td className="px-4 py-3 font-sans text-slate-900">Dr. Arvind Mehta (Campus Admin)</td>
                <td className="px-4 py-3">admin@campus.com</td>
                <td className="px-4 py-3">Admin@123</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Two-Column Student & Admin Demo Flows */}
      <div className="mt-8 grid gap-8 md:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <p className="font-mono text-xs font-semibold text-blue-800">Part 1</p>
          <h2 className="mt-1 font-display text-xl font-bold text-slate-900">
            Student Demo Workflow
          </h2>
          <ol className="mt-4 space-y-3 text-sm text-slate-700">
            <li>
              <strong className="text-slate-900">01. Login:</strong> Sign in at{' '}
              <Link to="/login" className="text-blue-800 underline">
                /login
              </Link>{' '}
              using <code className="font-mono text-xs">student@campus.com</code> /{' '}
              <code className="font-mono text-xs">Student@123</code>.
            </li>
            <li>
              <strong className="text-slate-900">02. Search &amp; Filter:</strong> Open{' '}
              <Link to="/found" className="text-blue-800 underline">
                Found Items
              </Link>
              , search by keyword (e.g. &ldquo;Calculator&rdquo; or &ldquo;Bottle&rdquo;), filter by location/category, and sort results.
            </li>
            <li>
              <strong className="text-slate-900">03. Report Item:</strong> Submit a new Lost item at{' '}
              <Link to="/report/lost" className="text-blue-800 underline">
                /report/lost
              </Link>{' '}
              (with optional photo upload) and confirm the generated Item ID appears in your Dashboard.
            </li>
            <li>
              <strong className="text-slate-900">04. Submit Claim:</strong> Open an active Found item reported by another user (such as the Blue Water Bottle or Casio Calculator) and submit an ownership claim with identifying proof.
            </li>
            <li>
              <strong className="text-slate-900">05. Verify RBAC Guard:</strong> Visit{' '}
              <Link to="/admin" className="text-blue-800 underline">
                /admin
              </Link>{' '}
              while logged in as a Student to confirm unauthorized access is blocked with a 403 page.
            </li>
          </ol>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <p className="font-mono text-xs font-semibold text-emerald-700">Part 2</p>
          <h2 className="mt-1 font-display text-xl font-bold text-slate-900">
            Admin Demo Workflow
          </h2>
          <ol className="mt-4 space-y-3 text-sm text-slate-700">
            <li>
              <strong className="text-slate-900">01. Login as Admin:</strong> Log out and sign in as{' '}
              <code className="font-mono text-xs">admin@campus.com</code> /{' '}
              <code className="font-mono text-xs">Admin@123</code>.
            </li>
            <li>
              <strong className="text-slate-900">02. Review Claims:</strong> Open the{' '}
              <Link to="/admin" className="text-blue-800 underline">
                Admin Console
              </Link>{' '}
              to view overview statistics and pending claims.
            </li>
            <li>
              <strong className="text-slate-900">03. Approve Claim:</strong> Click{' '}
              <strong>Approve</strong> on a pending claim — the item updates to{' '}
              <strong>CLAIMED</strong> and a notification is sent to the student.
            </li>
            <li>
              <strong className="text-slate-900">04. Mark Returned:</strong> Click{' '}
              <strong>Mark Returned</strong> — the claim becomes <strong>COMPLETED</strong>, the item becomes <strong>RETURNED</strong>, and the action is recorded in System Activity.
            </li>
            <li>
              <strong className="text-slate-900">05. Verify Notification:</strong> Sign back in as{' '}
              <code className="font-mono text-xs">student@campus.com</code> to see the incremented unread bell count and read the approval &amp; return notifications.
            </li>
          </ol>
        </section>
      </div>

      <div className="mt-8 flex flex-wrap gap-3">
        <Link
          to="/login"
          className="inline-flex items-center gap-2 rounded-lg bg-blue-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-900"
        >
          <span>Start Demo at Login Page</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
        <Link
          to="/found"
          className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50"
        >
          Browse Found Items
        </Link>
      </div>
    </main>
  );
}
