import { useEffect, useState, type FormEvent } from 'react';
import { Loader2, ShieldCheck, Sparkles, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { db } from '../lib/db';
import { verifyClaimApi } from '../lib/aiClient';
import type { ClaimRecord, ItemReport } from '../lib/types';

interface ClaimModalProps {
  foundItem: ItemReport | null;
  lostItemId?: string | null;
  onClose: () => void;
  onSubmitted?: (claim: ClaimRecord) => void;
}

/**
 * Ownership claim modal.
 * NEVER renders `foundItem.privateVerification` to the claimant.
 */
export function ClaimModal({ foundItem, lostItemId, onClose, onSubmitted }: ClaimModalProps) {
  const { activeUser, refreshData, addNotification } = useApp();
  const { notify } = useToast();

  const [answer, setAnswer] = useState('');
  const [contactNote, setContactNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!foundItem) return;
    setAnswer('');
    setContactNote(`Available near CS/IT Block after classes (${activeUser.email})`);
    setError('');
  }, [foundItem, activeUser.email]);

  useEffect(() => {
    if (!foundItem) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [foundItem, submitting, onClose]);

  if (!foundItem) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleaned = answer.trim();
    if (cleaned.length < 5) {
      setError('Please describe at least one specific identifying feature to help verify ownership.');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      const check = await verifyClaimApi(
        foundItem.title,
        foundItem.privateVerification || '',
        cleaned
      );

      const now = new Date().toISOString();
      const claim: ClaimRecord = {
        id: `clm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        itemId: foundItem.id,
        lostItemId: lostItemId || null,
        claimantId: activeUser.id,
        finderId: foundItem.reporterId,
        claimantAnswer: cleaned,
        contactNote: contactNote.trim() || `Contact ${activeUser.name} via campus email.`,
        verdict: check.data.verdict,
        verdictSource: check.meta.source === 'live' ? 'live' : 'offline-demo',
        verdictExplanation: check.data.explanation,
        matchedClues: check.data.matched_clues,
        mismatchedClues: check.data.mismatched_clues,
        status: 'PENDING',
        createdAt: now,
        updatedAt: now,
      };

      await db.claims.put(claim);
      await addNotification({
        userId: foundItem.reporterId,
        title: `New claim on ${foundItem.title}`,
        message: `${activeUser.name} submitted an ownership verification answer. Review manually in Received Claims.`,
        link: '/activity?tab=received-claims',
      });
      await refreshData();

      notify(
        check.meta.source === 'live'
          ? 'Claim submitted! AI pre-check sent privately to the finder for manual review.'
          : 'Claim submitted! Offline Demo check sent privately to the finder for manual review.',
        'success'
      );
      onSubmitted?.(claim);
      onClose();
    } catch {
      setError('Could not save your claim. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="claim-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs"
      onClick={() => {
        if (!submitting) onClose();
      }}
    >
      <div
        className="w-full max-w-lg rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EDE9FE] dark:bg-indigo-950 text-[#4F46E5] dark:text-indigo-300">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="claim-modal-title"
                className="text-lg font-bold text-[#0F172A] dark:text-white"
              >
                Verify Ownership &amp; Claim
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {foundItem.title} ({foundItem.code})
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Close claim dialog"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70 p-3.5 text-xs text-slate-700 dark:text-slate-300">
            <p className="font-semibold text-[#0F172A] dark:text-white">
              Verification question from finder
            </p>
            <p className="mt-1">
              {foundItem.verificationPrompt ||
                'Describe a specific hidden detail, sticker, engraving, wallpaper, or item inside that only the true owner would know.'}
            </p>
          </div>

          <div>
            <label
              htmlFor="claim-answer"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Your Ownership Proof
            </label>
            <textarea
              id="claim-answer"
              rows={3}
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="Mention a hidden scratch, sticker, inside pocket item, lock screen detail, or initials…"
              className="mt-1.5 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-[#0F172A] dark:text-white placeholder:text-slate-400 focus:border-[#4F46E5] focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div>
            <label
              htmlFor="claim-contact"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Pickup / Contact Note
            </label>
            <input
              id="claim-contact"
              type="text"
              value={contactNote}
              onChange={(e) => setContactNote(e.target.value)}
              placeholder="Where and when you can meet on campus"
              className="mt-1.5 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-[#0F172A] dark:text-white placeholder:text-slate-400 focus:border-[#4F46E5] focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <p className="flex items-start gap-2 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
            <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#7C3AED]" />
            <span>
              Your answer is checked privately against the finder&apos;s hidden note (never shown to you). The finder always makes the final approve or reject decision.
            </span>
          </p>

          {error && (
            <p className="rounded-xl bg-rose-50 dark:bg-rose-950/40 px-3 py-2 text-xs font-medium text-rose-700 dark:text-rose-300">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-[#4F46E5] px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {submitting ? 'Checking & Sending…' : 'Submit Claim'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
