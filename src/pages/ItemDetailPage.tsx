import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Edit3,
  Loader2,
  MessageSquare,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { apiFetch, ApiError, formatDateTime, formatShortDate } from '../lib/api';
import { CLAIM_STATUS_LABELS, ITEM_STATUS_LABELS } from '../lib/constants';
import type { ClaimRecord, ItemRecord } from '../lib/types';
import { claimCreateSchema, messageCreateSchema } from '../lib/validation';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ItemMedia } from '../components/ItemMedia';
import { getStatusTextClass } from '../components/ItemCard';
import { ConfirmDialog } from '../components/ConfirmDialog';

interface ItemDetailResponse {
  item: ItemRecord;
  userClaim: ClaimRecord | null;
  itemClaims: ClaimRecord[];
}

export function ItemDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user, refreshSession } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();

  const [data, setData] = useState<ItemDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  // Claim form state
  const [reason, setReason] = useState('');
  const [identifyingInfo, setIdentifyingInfo] = useState('');
  const [proof, setProof] = useState('');
  const [claimSubmitting, setClaimSubmitting] = useState(false);
  const [claimError, setClaimError] = useState<string | null>(null);

  // Contact reporter message state
  const [messageBody, setMessageBody] = useState('');
  const [messageSubmitting, setMessageSubmitting] = useState(false);
  const [messageSent, setMessageSent] = useState(false);
  const [messageError, setMessageError] = useState<string | null>(null);

  // Review & delete actions
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadItem = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setNotFound(false);
    try {
      const res = await apiFetch<ItemDetailResponse>(`/api/items/${id}`);
      setData(res);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        setNotFound(true);
      }
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadItem();
  }, [loadItem]);

  const handleClaimSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data) return;
    setClaimError(null);

    const parsed = claimCreateSchema.safeParse({
      itemId: data.item.id,
      reason,
      identifyingInfo,
      proof,
    });

    if (!parsed.success) {
      setClaimError(parsed.error.issues[0]?.message || 'Please complete the claim form.');
      return;
    }

    setClaimSubmitting(true);
    try {
      await apiFetch('/api/claims', {
        method: 'POST',
        body: JSON.stringify(parsed.data),
      });
      notify('Claim submitted! Status is now Pending Review.', 'success');
      setReason('');
      setIdentifyingInfo('');
      setProof('');
      await Promise.all([loadItem(), refreshSession()]);
    } catch (err) {
      setClaimError(err instanceof ApiError ? err.message : 'Unable to submit claim.');
    } finally {
      setClaimSubmitting(false);
    }
  };

  const handleMessageSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data) return;
    setMessageError(null);

    const parsed = messageCreateSchema.safeParse({
      itemId: data.item.id,
      body: messageBody,
    });
    if (!parsed.success) {
      setMessageError(parsed.error.issues[0]?.message || 'Enter a message.');
      return;
    }

    setMessageSubmitting(true);
    try {
      await apiFetch('/api/messages', {
        method: 'POST',
        body: JSON.stringify(parsed.data),
      });
      setMessageBody('');
      setMessageSent(true);
      notify('Message delivered to the reporter via Campus Lost & Found.', 'success');
    } catch (err) {
      setMessageError(err instanceof ApiError ? err.message : 'Failed to send message.');
    } finally {
      setMessageSubmitting(false);
    }
  };

  const handleClaimReview = async (
    claimId: string,
    action: 'APPROVE' | 'REJECT' | 'MARK_RETURNED'
  ) => {
    setReviewingId(claimId);
    try {
      await apiFetch(`/api/claims/${claimId}/review`, {
        method: 'PATCH',
        body: JSON.stringify({ action }),
      });
      notify(
        action === 'APPROVE'
          ? 'Claim approved and claimant notified.'
          : action === 'REJECT'
            ? 'Claim rejected and claimant notified.'
            : 'Item marked as returned and claim completed.',
        'success'
      );
      await Promise.all([loadItem(), refreshSession()]);
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Failed to update claim.', 'error');
    } finally {
      setReviewingId(null);
    }
  };

  const handleDeleteItem = async () => {
    if (!data) return;
    setDeleting(true);
    try {
      await apiFetch(`/api/items/${data.item.id}`, { method: 'DELETE' });
      notify('Item report deleted.', 'info');
      navigate('/dashboard');
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Failed to delete item.', 'error');
    } finally {
      setDeleting(false);
      setConfirmDeleteOpen(false);
    }
  };

  if (loading) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="h-96 animate-pulse rounded-xl border border-slate-200 bg-white" />
      </main>
    );
  }

  if (notFound || !data) {
    return (
      <main className="mx-auto max-w-xl px-4 py-20 text-center">
        <p className="font-mono text-xs font-medium text-slate-500">404 · ITEM NOT FOUND</p>
        <h1 className="mt-2 font-display text-2xl font-bold text-slate-900">
          This report does not exist or was removed
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          The listing may have been deleted by its reporter or archived by an administrator.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            to="/found"
            className="rounded-lg bg-blue-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-900"
          >
            Browse Found Items
          </Link>
          <Link
            to="/lost"
            className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Browse Lost Items
          </Link>
        </div>
      </main>
    );
  }

  const { item, userClaim, itemClaims } = data;
  const isLost = item.type === 'LOST';
  const isOwner = user?.id === item.reportedById;
  const isAdmin = user?.role === 'ADMIN';
  const canManage = Boolean(isOwner || isAdmin);

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          to={isLost ? '/lost' : '/found'}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to {isLost ? 'Lost Items' : 'Found Items'}</span>
        </Link>

        {canManage && (
          <div className="flex items-center gap-2">
            <Link
              to={`/items/${item.id}/edit`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <Edit3 className="h-4 w-4" aria-hidden="true" />
              <span>Edit Report</span>
            </Link>
            <button
              type="button"
              onClick={() => setConfirmDeleteOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3.5 py-2 text-sm font-medium text-red-700 hover:bg-red-50 cursor-pointer"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              <span>Delete</span>
            </button>
          </div>
        )}
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-12">
        {/* Left column: Photo + full description & details */}
        <div className="space-y-6 lg:col-span-7">
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <ItemMedia
              imageUrl={item.imageUrl}
              title={item.title}
              category={item.category}
              color={item.color}
              className="aspect-[16/10]"
            />

            <div className="p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 font-semibold">
                  <span className={isLost ? 'text-red-700' : 'text-emerald-700'}>
                    {isLost ? 'Lost Report' : 'Found Report'}
                  </span>
                  <span aria-hidden="true" className="text-slate-300">
                    ·
                  </span>
                  <span className={getStatusTextClass(item.status)}>
                    {ITEM_STATUS_LABELS[item.status] ?? item.status}
                  </span>
                </div>
                <span className="font-mono text-xs text-slate-500 tabular-nums">
                  ID: {item.itemCode}
                </span>
              </div>

              <h1 className="mt-3 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                {item.title}
              </h1>

              <p className="mt-4 text-sm leading-relaxed text-slate-700 whitespace-pre-line">
                {item.description}
              </p>

              {item.additionalInfo && (
                <div className="mt-5 border-t border-slate-100 pt-4">
                  <h2 className="text-xs font-semibold text-slate-900">
                    Additional Notes
                  </h2>
                  <p className="mt-1 text-sm leading-relaxed text-slate-600">
                    {item.additionalInfo}
                  </p>
                </div>
              )}

              {/* Structured Specification Grid */}
              <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-slate-200 pt-6 text-sm sm:grid-cols-3">
                <div>
                  <dt className="text-xs text-slate-500">Category</dt>
                  <dd className="mt-0.5 font-medium text-slate-900">{item.category}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Brand</dt>
                  <dd className="mt-0.5 font-medium text-slate-900">
                    {item.brand || 'Not specified'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Color</dt>
                  <dd className="mt-0.5 font-medium text-slate-900">{item.color}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">
                    {isLost ? 'Location Lost' : 'Location Found'}
                  </dt>
                  <dd className="mt-0.5 font-medium text-slate-900">{item.location}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">
                    {isLost ? 'Date Lost' : 'Date Found'}
                  </dt>
                  <dd className="mt-0.5 font-medium text-slate-900 tabular-nums">
                    {formatShortDate(item.date)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Reported On</dt>
                  <dd className="mt-0.5 font-medium text-slate-900 tabular-nums">
                    {formatShortDate(item.createdAt)}
                  </dd>
                </div>
              </dl>

              {/* Reporter Attribution (Publicly safe — no email/phone leaked) */}
              <div className="mt-6 flex items-center justify-between gap-4 border-t border-slate-200 pt-5 text-sm">
                <div>
                  <p className="text-xs text-slate-500">Reported By</p>
                  <p className="mt-0.5 font-medium text-slate-900">
                    {item.reportedBy?.name ?? 'Campus Member'}
                    <span className="ml-2 text-xs font-normal text-slate-500">
                      {item.reportedBy?.role} · {item.reportedBy?.department}
                    </span>
                  </p>
                </div>
                <p className="text-xs text-slate-500">Contact protected by campus relay</p>
              </div>
            </div>
          </div>

          {/* Incoming Claims Review Table (Visible ONLY to item reporter or ADMIN) */}
          {canManage && item.type === 'FOUND' && (
            <section className="rounded-xl border border-slate-200 bg-white p-6">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Ownership Claims ({itemClaims.length})
                </h2>
                <span className="text-xs text-slate-500">
                  Visible to reporter &amp; admin
                </span>
              </div>

              {itemClaims.length === 0 ? (
                <p className="mt-4 text-sm text-slate-600">
                  No claims have been submitted for this found item yet.
                </p>
              ) : (
                <div className="mt-4 divide-y divide-slate-200">
                  {itemClaims.map((claim) => (
                    <div key={claim.id} className="py-4 first:pt-0 last:pb-0">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <p className="font-semibold text-slate-900">
                          {claim.claimant?.name}{' '}
                          <span className="font-mono font-normal text-slate-500">
                            ({claim.claimant?.collegeId} · {claim.claimant?.role})
                          </span>
                        </p>
                        <span className="font-medium text-blue-800">
                          {CLAIM_STATUS_LABELS[claim.status] ?? claim.status}
                        </span>
                      </div>

                      <p className="mt-2 text-sm text-slate-700">
                        <strong className="font-medium text-slate-900">Reason:</strong>{' '}
                        {claim.reason}
                      </p>
                      <p className="mt-1 text-sm text-slate-700">
                        <strong className="font-medium text-slate-900">Identifying info:</strong>{' '}
                        {claim.identifyingInfo}
                      </p>
                      {claim.proof && (
                        <p className="mt-1 text-sm text-slate-600">
                          <strong className="font-medium text-slate-900">Proof:</strong>{' '}
                          {claim.proof}
                        </p>
                      )}
                      <p className="mt-1 text-xs text-slate-400 tabular-nums">
                        Submitted {formatDateTime(claim.createdAt)}
                      </p>

                      {(claim.status === 'PENDING' || claim.status === 'APPROVED') && (
                        <div className="mt-3 flex flex-wrap gap-2">
                          {claim.status === 'PENDING' && (
                            <button
                              type="button"
                              disabled={reviewingId === claim.id}
                              onClick={() => handleClaimReview(claim.id, 'APPROVE')}
                              className="rounded-lg bg-blue-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-900 disabled:opacity-50 cursor-pointer"
                            >
                              Approve Claim
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={reviewingId === claim.id}
                            onClick={() => handleClaimReview(claim.id, 'MARK_RETURNED')}
                            className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50 cursor-pointer"
                          >
                            Mark as Returned
                          </button>
                          <button
                            type="button"
                            disabled={reviewingId === claim.id}
                            onClick={() => handleClaimReview(claim.id, 'REJECT')}
                            className="rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50 cursor-pointer"
                          >
                            Reject
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}
        </div>

        {/* Right column: Claim Item (FOUND) or Contact Reporter (LOST / FOUND) */}
        <aside className="space-y-6 lg:col-span-5">
          {!isLost && (
            <section className="rounded-xl border border-slate-200 bg-white p-6">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-blue-800" aria-hidden="true" />
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Claim This Item
                </h2>
              </div>

              {!user ? (
                <div className="mt-4">
                  <p className="text-sm leading-relaxed text-slate-600">
                    Sign in with your campus account to submit an ownership claim and track verification status.
                  </p>
                  <Link
                    to={`/login?next=${encodeURIComponent(`/items/${item.id}`)}`}
                    className="mt-4 inline-flex w-full items-center justify-center rounded-lg bg-blue-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-900"
                  >
                    Sign In to Claim Item
                  </Link>
                </div>
              ) : isOwner ? (
                <p className="mt-3 text-sm leading-relaxed text-slate-600">
                  You reported this found item. You cannot claim your own listing; review incoming claims on the left or from your dashboard.
                </p>
              ) : userClaim ? (
                <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm">
                  <div className="flex items-center gap-2 font-semibold text-slate-900">
                    <CheckCircle2 className="h-4 w-4 text-blue-800" aria-hidden="true" />
                    <span>
                      Your Claim Status:{' '}
                      {CLAIM_STATUS_LABELS[userClaim.status] ?? userClaim.status}
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-slate-600">
                    Submitted on {formatDateTime(userClaim.createdAt)}
                  </p>
                  {userClaim.reviewNote && (
                    <p className="mt-2 border-t border-slate-200 pt-2 text-xs text-slate-700">
                      <strong className="font-semibold">Reviewer Note:</strong>{' '}
                      {userClaim.reviewNote}
                    </p>
                  )}
                  <Link
                    to="/dashboard"
                    className="mt-3 inline-block text-xs font-semibold text-blue-800 hover:underline"
                  >
                    Track in My Dashboard →
                  </Link>
                </div>
              ) : item.status !== 'ACTIVE' ? (
                <p className="mt-3 text-sm text-slate-600">
                  This item is currently marked as{' '}
                  <strong className="text-slate-900">
                    {ITEM_STATUS_LABELS[item.status] ?? item.status}
                  </strong>{' '}
                  and is no longer accepting new claims.
                </p>
              ) : (
                <form onSubmit={handleClaimSubmit} className="mt-4 space-y-4">
                  <p className="text-xs leading-relaxed text-slate-600">
                    Provide accurate details that only the rightful owner would know. Your claim will be reviewed by the finder or campus admin.
                  </p>

                  {claimError && (
                    <div
                      role="alert"
                      className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800"
                    >
                      {claimError}
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="claim-reason"
                      className="block text-xs font-semibold text-slate-800"
                    >
                      Why do you believe this is your item? *
                    </label>
                    <textarea
                      id="claim-reason"
                      rows={3}
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      placeholder="Explain when and where you lost it..."
                      className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-800 focus:outline-none"
                      required
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="claim-identifying"
                      className="block text-xs font-semibold text-slate-800"
                    >
                      Additional identifying information *
                    </label>
                    <textarea
                      id="claim-identifying"
                      rows={3}
                      value={identifyingInfo}
                      onChange={(e) => setIdentifyingInfo(e.target.value)}
                      placeholder="Unique scratches, stickers, initials, lock screen, or contents inside..."
                      className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-800 focus:outline-none"
                      required
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="claim-proof"
                      className="block text-xs font-semibold text-slate-800"
                    >
                      Proof / Receipt details (optional)
                    </label>
                    <input
                      id="claim-proof"
                      type="text"
                      value={proof}
                      onChange={(e) => setProof(e.target.value)}
                      placeholder="e.g., Serial number match, purchase invoice, or photo"
                      className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-800 focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={claimSubmitting}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-900 disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    {claimSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                    <span>Submit Ownership Claim</span>
                  </button>
                </form>
              )}
            </section>
          )}

          {/* Platform Contact Reporter Panel */}
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-5 w-5 text-slate-700" aria-hidden="true" />
              <h2 className="font-display text-lg font-bold text-slate-900">
                {isLost ? 'Have You Seen This Item?' : 'Message the Reporter'}
              </h2>
            </div>

            {!user ? (
              <div className="mt-3">
                <p className="text-sm text-slate-600">
                  Sign in to send a private campus message to{' '}
                  <strong className="font-medium text-slate-900">
                    {item.reportedBy?.name}
                  </strong>{' '}
                  without revealing personal email addresses or phone numbers.
                </p>
                <Link
                  to={`/login?next=${encodeURIComponent(`/items/${item.id}`)}`}
                  className="mt-4 inline-flex w-full items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
                >
                  Sign In to Send Message
                </Link>
              </div>
            ) : isOwner ? (
              <p className="mt-3 text-sm text-slate-600">
                This is your listing. Any campus messages from students or staff will appear in your{' '}
                <Link to="/dashboard?tab=messages" className="font-medium text-blue-800 hover:underline">
                  Dashboard Messages
                </Link>
                .
              </p>
            ) : (
              <form onSubmit={handleMessageSubmit} className="mt-4 space-y-3">
                <p className="text-xs leading-relaxed text-slate-600">
                  {isLost
                    ? 'Found this item or have a sighting tip? Send a platform message to notify the owner immediately.'
                    : 'Ask a clarifying question about pickup timing or campus desk drop-off.'}
                </p>

                {messageError && (
                  <p role="alert" className="text-xs text-red-700">
                    {messageError}
                  </p>
                )}

                {messageSent && (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                    Your message was sent and the reporter has been notified.
                  </div>
                )}

                <div>
                  <label htmlFor="contact-message-body" className="sr-only">
                    Message to reporter
                  </label>
                  <textarea
                    id="contact-message-body"
                    rows={3}
                    value={messageBody}
                    onChange={(e) => setMessageBody(e.target.value)}
                    placeholder={
                      isLost
                        ? 'e.g., I turned a matching item in at the Central Library desk...'
                        : 'e.g., What hours is the desk open for pickup verification?'
                    }
                    className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-800 focus:outline-none"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={messageSubmitting}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-900 bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {messageSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>Send Campus Message</span>
                </button>
              </form>
            )}
          </section>
        </aside>
      </div>

      <ConfirmDialog
        open={confirmDeleteOpen}
        title="Delete this item report?"
        description={`This will permanently remove "${item.title}" (${item.itemCode}) and any associated claims.`}
        confirmLabel="Delete Report"
        loading={deleting}
        onConfirm={handleDeleteItem}
        onCancel={() => setConfirmDeleteOpen(false)}
      />
    </main>
  );
}
