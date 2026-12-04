import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';

function addDays(iso, n) {
  const d = new Date(iso);
  d.setDate(d.getDate() + n);
  return d;
}

function isoDate(d) {
  return d.toISOString().slice(0, 10);
}

/** A 28-day strip showing which days are already booked. */
function AvailabilityStrip({ ranges }) {
  const days = useMemo(() => {
    const booked = new Set();
    for (const r of ranges) {
      let d = new Date(r.startDate);
      const end = new Date(r.endDate);
      while (d <= end) {
        booked.add(isoDate(d));
        d = addDays(d, 1);
      }
    }
    return Array.from({ length: 28 }, (_, i) => {
      const d = addDays(new Date(), i);
      return { date: isoDate(d), booked: booked.has(isoDate(d)), n: d.getDate() };
    });
  }, [ranges]);

  return (
    <div>
      <p className="mb-2 text-xs uppercase tracking-wide text-parchment-dim">
        Next 28 days
      </p>
      <div className="grid grid-cols-7 gap-1 sm:grid-cols-[repeat(14,minmax(0,1fr))]">
        {days.map((d) => (
          <div
            key={d.date}
            title={d.booked ? `${d.date} — booked` : `${d.date} — free`}
            aria-label={`${d.date}, ${d.booked ? 'booked' : 'free'}`}
            className={`grid h-8 place-items-center rounded text-xs ${
              d.booked
                ? 'bg-rose-400/25 text-rose-200'
                : 'bg-emerald-400/10 text-emerald-200/70'
            }`}
          >
            {d.n}
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-4 text-xs text-parchment-dim">
        <span className="flex items-center gap-1">
          <span className="h-2 w-2 rounded bg-emerald-400/40" /> free
        </span>
        <span className="flex items-center gap-1">
          <span className="h-2 w-2 rounded bg-rose-400/60" /> booked
        </span>
      </div>
    </div>
  );
}

export default function EquipmentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [item, setItem] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [myRentals, setMyRentals] = useState([]);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewing, setReviewing] = useState(false);
  const [reviewError, setReviewError] = useState('');
  const [ranges, setRanges] = useState([]);
  const [error, setError] = useState('');

  const today = isoDate(new Date());
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(isoDate(addDays(new Date(), 2)));
  const [units, setUnits] = useState(1);
  const [booking, setBooking] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const [booked, setBooked] = useState(null);

  useEffect(() => {
    api(`/equipment/${id}`).then(setItem).catch((e) => setError(e.message));
    api(`/equipment/${id}/reviews`).then(setReviews).catch(() => {});
    api(`/equipment/${id}/booked-dates`).then(setRanges).catch(() => {});
  }, [id]);

  useEffect(() => {
    if (!user) {
      setMyRentals([]);
      return;
    }
    api('/rentals/me', { auth: true }).then(setMyRentals).catch(() => {});
  }, [user]);

  const reviewableRental = myRentals.find(
    (rental) =>
      String(rental.equipmentId) === String(id) &&
      rental.status === 'RETURNED' &&
      !rental.review,
  );

  async function submitReview(e) {
    e.preventDefault();
    if (!reviewableRental) return;
    setReviewing(true);
    setReviewError('');
    try {
      const review = await api(`/equipment/${id}/reviews`, {
        method: 'POST',
        auth: true,
        body: {
          rentalId: reviewableRental.id,
          rating: Number(reviewRating),
          comment: reviewComment.trim() || undefined,
        },
      });
      setReviews((current) => [review, ...current]);
      setMyRentals((current) =>
        current.map((rental) =>
          rental.id === reviewableRental.id ? { ...rental, review: { id: review.id } } : rental,
        ),
      );
      setReviewComment('');
    } catch (err) {
      setReviewError(err.message);
    } finally {
      setReviewing(false);
    }
  }

  const days = Math.max(
    1,
    Math.ceil((new Date(endDate) - new Date(startDate)) / 86400000),
  );
  const estimate = item ? item.ratePerDay * units * days : 0;

  async function book(e) {
    e.preventDefault();
    setBookingError('');
    setBooked(null);
    setBooking(true);
    try {
      const rental = await api('/rentals', {
        method: 'POST',
        auth: true,
        body: { equipmentId: Number(id), units, startDate, endDate },
      });
      setBooked(rental);
      api(`/equipment/${id}/booked-dates`).then(setRanges).catch(() => {});
    } catch (err) {
      setBookingError(err.message);
    } finally {
      setBooking(false);
    }
  }

  if (error) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <p className="rounded-lg border border-rose-400/30 bg-rose-400/10 px-4 py-3 text-rose-300">
          {error}
        </p>
      </div>
    );
  }

  if (!item) {
    return <p className="py-16 text-center text-parchment-dim">Loading…</p>;
  }

  const field =
    'w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2.5 text-sm text-parchment outline-none focus:border-gold/60';

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <button
        onClick={() => navigate(-1)}
        className="mb-6 text-sm text-parchment-dim hover:text-gold-soft"
      >
        ← Back to catalog
      </button>

      <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr]">
        <div>
          {item.imageUrl ? (
            <img
              src={item.imageUrl}
              alt={item.title}
              className="h-80 w-full rounded-xl object-cover"
            />
          ) : (
            <div className="grid h-80 w-full place-items-center rounded-xl bg-gradient-to-br from-ground-soft to-ground-deep">
              <span className="font-display text-6xl text-gold/30">
                {item.title.slice(0, 2).toUpperCase()}
              </span>
            </div>
          )}

          <h1 className="mt-6 text-3xl text-parchment">{item.title}</h1>
          <p className="mt-2 text-parchment-dim">
            {item.county}
            {item.category?.name ? ` · ${item.category.name}` : ''} ·{' '}
            {item.condition?.toLowerCase()} condition
          </p>

          {item.description && (
            <p className="mt-4 leading-relaxed text-parchment-dim">
              {item.description}
            </p>
          )}

          <div className="mt-6 rounded-xl border border-white/10 bg-white/5 p-4">
            <AvailabilityStrip ranges={ranges} />
          </div>

          <div className="mt-6">
            <h2 className="text-xl text-parchment">
              Reviews{' '}
              <span className="text-sm text-parchment-dim">
                ({reviews.length})
              </span>
            </h2>
            {reviews.length === 0 ? (
              <p className="mt-3 text-sm text-parchment-dim">
                No reviews yet. They can only be left after a completed rental.
              </p>
            ) : (
              <ul className="mt-4 space-y-3">
                {reviews.map((r) => (
                  <li
                    key={r.id}
                    className="rounded-lg border border-white/10 bg-white/5 p-4"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-sm text-parchment">{r.author?.name}</p>
                      <p className="text-gold-soft">
                        {'★'.repeat(r.rating)}
                        <span className="text-white/15">
                          {'★'.repeat(5 - r.rating)}
                        </span>
                      </p>
                    </div>
                    {r.comment && (
                      <p className="mt-2 text-sm text-parchment-dim">{r.comment}</p>
                    )}
                  </li>
                ))}
              </ul>
            )}

            {reviewableRental && (
              <form
                onSubmit={submitReview}
                className="mt-5 space-y-3 rounded-xl border border-white/10 bg-white/5 p-4"
              >
                <h3 className="font-display text-lg text-parchment">Review your rental</h3>
                <label className="block text-sm text-parchment-dim">
                  Rating
                  <select
                    value={reviewRating}
                    onChange={(e) => setReviewRating(Number(e.target.value))}
                    className="mt-1 block rounded-lg border border-white/15 bg-ground-soft px-3 py-2 text-parchment"
                  >
                    {[5, 4, 3, 2, 1].map((rating) => (
                      <option key={rating} value={rating}>{rating} stars</option>
                    ))}
                  </select>
                </label>
                <label className="block text-sm text-parchment-dim">
                  Comment (optional)
                  <textarea
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    rows={3}
                    className="mt-1 w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-parchment outline-none focus:border-gold/60"
                  />
                </label>
                {reviewError && (
                  <p className="text-sm text-rose-300">{reviewError}</p>
                )}
                <button
                  type="submit"
                  disabled={reviewing}
                  className="rounded-lg bg-gold px-4 py-2 text-sm font-semibold text-ground-deep hover:bg-gold-soft disabled:opacity-50"
                >
                  {reviewing ? 'Submitting…' : 'Submit review'}
                </button>
              </form>
            )}
          </div>
        </div>

        <aside className="h-fit rounded-xl border border-white/10 bg-white/5 p-5 lg:sticky lg:top-20">
          <p className="text-gold">
            <span className="text-3xl font-semibold">
              KES {item.ratePerDay.toLocaleString()}
            </span>
            <span className="text-sm text-parchment-dim"> /day</span>
          </p>
          <p className="mt-1 text-sm text-parchment-dim">
            {item.availableUnits} of {item.totalUnits} available
          </p>

          {booked ? (
            <div className="mt-5 rounded-lg border border-emerald-400/30 bg-emerald-400/10 p-4">
              <p className="font-semibold text-emerald-300">Rental requested</p>
              <p className="mt-1 text-sm text-emerald-200/80">
                Total KES {booked.totalCost.toLocaleString()} · waiting for
                approval
              </p>
              <button
                onClick={() => navigate('/rentals')}
                className="mt-3 text-sm text-gold-soft hover:underline"
              >
                View my rentals →
              </button>
            </div>
          ) : user ? (
            <form onSubmit={book} className="mt-5 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs text-parchment-dim">
                    From
                  </label>
                  <input
                    type="date"
                    value={startDate}
                    min={today}
                    onChange={(e) => setStartDate(e.target.value)}
                    className={field}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-parchment-dim">To</label>
                  <input
                    type="date"
                    value={endDate}
                    min={startDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className={field}
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs text-parchment-dim">
                  Units
                </label>
                <input
                  type="number"
                  min={1}
                  max={item.totalUnits}
                  value={units}
                  onChange={(e) => setUnits(Number(e.target.value))}
                  className={field}
                />
              </div>

              <div className="flex items-center justify-between border-t border-white/10 pt-3 text-sm">
                <span className="text-parchment-dim">
                  {days} day{days === 1 ? '' : 's'} × {units} unit
                  {units === 1 ? '' : 's'}
                </span>
                <span className="font-semibold text-gold">
                  KES {estimate.toLocaleString()}
                </span>
              </div>

              {bookingError && (
                <p className="rounded-lg border border-rose-400/30 bg-rose-400/10 px-3 py-2 text-xs text-rose-300">
                  {bookingError}
                </p>
              )}

              <button
                disabled={booking}
                className="w-full rounded-lg bg-gold py-2.5 font-semibold text-ground-deep hover:bg-gold-soft disabled:opacity-50"
              >
                {booking ? 'Requesting…' : 'Request this equipment'}
              </button>
              <p className="text-center text-xs text-parchment-dim">
                The final total is calculated by the server.
              </p>
            </form>
          ) : (
            <button
              onClick={() => navigate('/login')}
              className="mt-5 w-full rounded-lg bg-gold py-2.5 font-semibold text-ground-deep hover:bg-gold-soft"
            >
              Sign in to rent
            </button>
          )}
        </aside>
      </div>
    </div>
  );
}
