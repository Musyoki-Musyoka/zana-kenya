import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api.js';
import StatusBadge from '../components/StatusBadge.jsx';

export default function MyRentals() {
  const [rentals, setRentals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  function load() {
    setLoading(true);
    api('/rentals/me', { auth: true })
      .then(setRentals)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }

  useEffect(load, []);

  if (loading) return <p className="py-16 text-center text-parchment-dim">Loading…</p>;

  if (error) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <p className="rounded-lg border border-rose-400/30 bg-rose-400/10 px-4 py-3 text-rose-300">
          {error}
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="text-4xl text-parchment">My rentals</h1>
      <p className="mt-1 text-parchment-dim">
        Everything you have requested, newest first.
      </p>

      {rentals.length === 0 ? (
        <div className="mt-10 rounded-xl border border-white/10 bg-white/5 p-10 text-center">
          <p className="font-display text-xl text-parchment">No rentals yet</p>
          <Link to="/" className="mt-3 inline-block text-gold-soft hover:underline">
            Browse the catalog →
          </Link>
        </div>
      ) : (
        <ul className="mt-8 space-y-3">
          {rentals.map((r) => (
            <li
              key={r.id}
              className="rounded-xl border border-white/10 bg-white/5 p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <Link
                    to={`/equipment/${r.equipmentId}`}
                    className="font-display text-lg text-parchment hover:text-gold-soft"
                  >
                    {r.equipmentName}
                  </Link>
                  <p className="mt-1 text-sm text-parchment-dim">
                    {new Date(r.startDate).toLocaleDateString()} →{' '}
                    {new Date(r.endDate).toLocaleDateString()} ·{' '}
                    {r.units} unit{r.units === 1 ? '' : 's'}
                  </p>
                </div>
                <div className="text-right">
                  <StatusBadge status={r.status} />
                  <p className="mt-2 text-gold">
                    KES {r.totalCost.toLocaleString()}
                  </p>
                </div>
              </div>

              {r.fineAmount > 0 && (
                <p className="mt-3 rounded-lg border border-rose-400/30 bg-rose-400/10 px-3 py-2 text-sm text-rose-300">
                  Late return fee: KES {r.fineAmount.toLocaleString()} (
                  {r.lateDays} day{r.lateDays === 1 ? '' : 's'} late)
                </p>
              )}

              {r.slot && (
                <p className="mt-3 text-sm text-parchment-dim">
                  Collection:{' '}
                  <span className="text-parchment">
                    {new Date(r.slot.date).toLocaleDateString()}{' '}
                    {r.slot.startTime}–{r.slot.endTime}
                  </span>
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
