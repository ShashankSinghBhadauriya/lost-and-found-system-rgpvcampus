import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { apiFetch, ApiError } from '../lib/api';
import type { ItemType } from '../lib/constants';
import type { ItemRecord } from '../lib/types';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ItemForm, type ItemFormValues } from '../components/ItemForm';

interface ReportItemPageProps {
  mode: 'create' | 'edit';
  type?: ItemType;
}

export function ReportItemPage({ mode, type = 'LOST' }: ReportItemPageProps) {
  const { id } = useParams<{ id: string }>();
  const { user, refreshSession } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();

  const [existingItem, setExistingItem] = useState<ItemRecord | null>(null);
  const [loading, setLoading] = useState(mode === 'edit');
  const [submitting, setSubmitting] = useState(false);
  const [createdItem, setCreatedItem] = useState<ItemRecord | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (mode !== 'edit' || !id) return;
    setLoading(true);
    apiFetch<{ item: ItemRecord }>(`/api/items/${id}`)
      .then((res) => {
        if (
          user &&
          res.item.reportedById !== user.id &&
          user.role !== 'ADMIN'
        ) {
          setLoadError('You do not have permission to edit this report.');
        } else {
          setExistingItem(res.item);
        }
      })
      .catch((err) => {
        setLoadError(
          err instanceof ApiError ? err.message : 'Unable to load item for editing.'
        );
      })
      .finally(() => setLoading(false));
  }, [mode, id, user]);

  const effectiveType: ItemType = existingItem?.type ?? type;
  const isLost = effectiveType === 'LOST';

  const handleSubmit = async (values: ItemFormValues & { type: ItemType }) => {
    setSubmitting(true);
    try {
      if (mode === 'edit' && id) {
        const res = await apiFetch<{ item: ItemRecord }>(`/api/items/${id}`, {
          method: 'PATCH',
          body: JSON.stringify(values),
        });
        notify('Report updated successfully.', 'success');
        navigate(`/items/${res.item.id}`);
      } else {
        const res = await apiFetch<{ item: ItemRecord }>('/api/items', {
          method: 'POST',
          body: JSON.stringify(values),
        });
        setCreatedItem(res.item);
        notify(
          `${isLost ? 'Lost' : 'Found'} report submitted (${res.item.itemCode}).`,
          'success'
        );
        await refreshSession();
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <div className="h-96 animate-pulse rounded-xl border border-slate-200 bg-white" />
      </main>
    );
  }

  if (loadError) {
    return (
      <main className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="rounded-xl border border-red-200 bg-white p-8">
          <h1 className="font-display text-xl font-bold text-slate-900">
            Cannot Edit Report
          </h1>
          <p className="mt-2 text-sm text-red-700">{loadError}</p>
          <Link
            to="/dashboard"
            className="mt-5 inline-flex rounded-lg bg-blue-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-900"
          >
            Return to Dashboard
          </Link>
        </div>
      </main>
    );
  }

  if (createdItem) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-14 sm:px-6">
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
            <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
          </div>
          <p className="mt-4 font-mono text-sm font-semibold text-blue-800">
            Item ID: {createdItem.itemCode}
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-slate-900">
            {createdItem.type === 'LOST'
              ? 'Lost Item Report Published'
              : 'Found Item Report Published'}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            <strong>{createdItem.title}</strong> ({createdItem.location}) is now marked{' '}
            <strong>ACTIVE</strong> on Campus Lost &amp; Found and appears in your dashboard.
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              to={`/items/${createdItem.id}`}
              className="rounded-lg bg-blue-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-900"
            >
              View Listing Details
            </Link>
            <Link
              to="/dashboard"
              className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50"
            >
              Go to My Dashboard
            </Link>
            <button
              type="button"
              onClick={() => setCreatedItem(null)}
              className="px-4 py-2.5 text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              Submit Another Report
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="border-b border-slate-200 pb-5">
        <p className={`text-xs font-semibold ${isLost ? 'text-red-700' : 'text-emerald-700'}`}>
          {mode === 'edit'
            ? `Edit Report · ${existingItem?.itemCode ?? ''}`
            : isLost
              ? 'Lost Property Submission'
              : 'Found Property Submission'}
        </p>
        <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-slate-900">
          {mode === 'edit'
            ? 'Update Item Report'
            : isLost
              ? 'Report a Lost Item'
              : 'Report a Found Item'}
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">
          {mode === 'edit'
            ? 'Update item details, location, or attached photograph.'
            : isLost
              ? 'Provide accurate details about your misplaced item so students and staff can alert you immediately.'
              : 'Catalog a found item publicly so its rightful owner can submit a verified ownership claim.'}
        </p>
      </div>

      <div className="mt-6 rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <ItemForm
          type={effectiveType}
          mode={mode}
          initialValues={
            existingItem
              ? {
                  title: existingItem.title,
                  category: existingItem.category,
                  description: existingItem.description,
                  brand: existingItem.brand,
                  color: existingItem.color,
                  location: existingItem.location,
                  date: existingItem.date,
                  imageUrl: existingItem.imageUrl,
                  additionalInfo: existingItem.additionalInfo,
                }
              : undefined
          }
          onSubmit={handleSubmit}
          submitting={submitting}
        />
      </div>
    </main>
  );
}
