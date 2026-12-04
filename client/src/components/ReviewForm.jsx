import { useEffect, useMemo, useState } from 'react';
import { api } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';

/**
 * Z-42 — leave a review.
 *
 * The server is the authority on who may review (it checks the rental is
 * yours, for this item, and RETURNED). This component only asks it which
 * rentals are eligible, so the UI never offers a button that will 400.
 */
export default function ReviewForm({ equipmentId, onPosted }) {
  const { user } = useAuth();

  const [rentals, setRentals] = useState([]);
  const [loading, setLoading] = useState(false);
  const [rentalId, setRentalId] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  // A rental is reviewable if it is finished and has no review attached yet.
  const reviewable = useMemo(
    () => rentals.filter((r) => r.status === 'RETURNED' && !r.review),
    [rentals],
  );

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    api('/rentals/me', { auth: true })
      .then((rows) => {
        setRentals(
          rows.filter((r) => Number(r.equipmentId) === Number(equipmentId)),
        );
      })
      .catch(() => setRentals([]))
      .finally(() => setLoading(false));
  }, [user, equipmentId]);

  useEffect(() => {
    if (reviewable.length && !rentalId) setRentalId(String(reviewable[0].id));
  }, [reviewable, rentalId]);

  if (!user || loading) return null;

  if (done) {
    return (
      <p className="mt-4 rounded-lg border border-emerald-400/30 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-200">
        Thanks — your review is published.
      </p>
    );
  }

  if (!reviewable.length) {
    return (
      <p className="mt-4 rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-sm text-parchment-dim">
        Reviews open once a rental of this item has been completed. You have no
        finished rentals of this item left to review.
      </p>
    );
  }

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const review = await api(`/equipment/${equipmentId}/reviews`, {
        method: 'POST',
        auth: true,
        body: {
          rentalId: Number(rentalId),
          rating,
          comment: comment.trim() || undefined,
        },
      });
      setDone(true);
      setComment('');
      if (onPosted) onPosted(review);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const field =
    'w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2.5 text-sm text-parchment outline-none focus:border-gold/60';

  return (
    <form
      onSubmit={submit}
      className="mt-4 rounded-xl border border-white/10 bg-white/5 p-4"
    >
      <p className="text-sm text-parchment">Leave a review</p>

      <div className="mt-3">
        <label className="mb-1 block text-xs text-parchment-dim">
          Which rental?
        </label>
        <select
          value={rentalId}
          onChange={(e) => setRentalId(e.target.value)}
          className={field}
        >
          {reviewable.map((r) => (
            <option key={r.id} value={r.id}>
              #{r.id} · {new Date(r.startDate).toLocaleDateString()} →{' '}
              {new Date(r.endDate).toLocaleDateString()} · KES{' '}
              {r.totalCost.toLocaleString()}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-3">
        <label className="mb-1 block text-xs text-parchment-dim">Rating</label>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setRating(n)}
              aria-label={`${n} star${n === 1 ? '' : 's'}`}
              className={`text-2xl leading-none transition ${
                n <= rating ? 'text-gold' : 'text-white/15 hover:text-gold/40'
              }`}
            >
              ★
            </button>
          ))}
        </div>
      </div>

      <div className="mt-3">
        <label className="mb-1 block text-xs text-parchment-dim">
          Comment (optional)
        </label>
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          rows={3}
          maxLength={500}
          placeholder="Was it delivered on time? Did it work as described?"
          className={field}
        />
      </div>

      {error && (
        <p className="mt-3 rounded-lg border border-rose-400/30 bg-rose-400/10 px-3 py-2 text-xs text-rose-300">
          {error}
        </p>
      )}

      <button
        disabled={busy}
        className="mt-4 w-full rounded-lg bg-gold py-2.5 font-semibold text-ground-deep hover:bg-gold-soft disabled:opacity-50"
      >
        {busy ? 'Publishing…' : 'Publish review'}
      </button>
      <p className="mt-2 text-center text-xs text-parchment-dim">
        Only a completed rental you own can be reviewed, once.
      </p>
    </form>
  );
}
