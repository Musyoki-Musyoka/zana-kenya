import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import StatusBadge from '../components/StatusBadge.jsx';

const TABS = ['Listings', 'Rentals'];

export default function Admin() {
  const [tab, setTab] = useState('Listings');
  const [listings, setListings] = useState([]);
  const [rentals, setRentals] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  function load() {
    if (tab === 'Listings') {
      api('/admin/equipment', { auth: true })
        .then(setListings)
        .catch((e) => setError(e.message));
    } else {
      api('/rentals', { auth: true })
        .then(setRentals)
        .catch((e) => setError(e.message));
    }
  }

  useEffect(load, [tab]);

  async function setStatus(id, status) {
    setBusy(true);
    setError('');
    try {
      await api(`/admin/equipment/${id}`, {
        method: 'PATCH',
        auth: true,
        body: { status },
      });
      load();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function advance(rental, status) {
    setBusy(true);
    setError('');
    try {
      await api(`/rentals/${rental.id}/status`, {
        method: 'PATCH',
        auth: true,
        body: { status },
      });
      load();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  const NEXT = {
    REQUESTED: ['APPROVED', 'CANCELLED'],
    APPROVED: ['OUT_FOR_DELIVERY', 'CANCELLED'],
    OUT_FOR_DELIVERY: ['DELIVERED'],
    DELIVERED: ['RETURNED'],
    RETURNED: [],
    CANCELLED: [],
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="text-4xl text-parchment">Admin</h1>
      <p className="mt-1 text-parchment-dim">
        Approve listings and move rentals through their lifecycle.
      </p>

      <div className="mt-6 flex gap-1 border-b border-white/10">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 text-sm ${
              tab === t
                ? 'border-b-2 border-gold text-gold-soft'
                : 'text-parchment-dim hover:text-parchment'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {error && (
        <p className="mt-4 rounded-lg border border-rose-400/30 bg-rose-400/10 px-3 py-2 text-sm text-rose-300">
          {error}
        </p>
      )}

      {tab === 'Listings' && (
        <ul className="mt-4 space-y-2">
          {listings.map((l) => (
            <li
              key={l.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-white/10 bg-white/5 p-4"
            >
              <div>
                <p className="text-parchment">{l.title}</p>
                <p className="text-xs text-parchment-dim">
                  {l.owner?.name} · {l.county} · KES{' '}
                  {l.ratePerDay.toLocaleString()}/day
                </p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={l.status} />
                {l.status !== 'APPROVED' && (
                  <button
                    disabled={busy}
                    onClick={() => setStatus(l.id, 'APPROVED')}
                    className="rounded-lg bg-emerald-500/20 px-3 py-1.5 text-xs text-emerald-300 hover:bg-emerald-500/30"
                  >
                    Approve
                  </button>
                )}
                {l.status !== 'REJECTED' && (
                  <button
                    disabled={busy}
                    onClick={() => setStatus(l.id, 'REJECTED')}
                    className="rounded-lg bg-rose-500/20 px-3 py-1.5 text-xs text-rose-300 hover:bg-rose-500/30"
                  >
                    Reject
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {tab === 'Rentals' && (
        <ul className="mt-4 space-y-2">
          {rentals.map((r) => (
            <li
              key={r.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-white/10 bg-white/5 p-4"
            >
              <div>
                <p className="text-parchment">{r.equipmentName}</p>
                <p className="text-xs text-parchment-dim">
                  {r.user?.name} · {new Date(r.startDate).toLocaleDateString()} →{' '}
                  {new Date(r.endDate).toLocaleDateString()} · KES{' '}
                  {r.totalCost.toLocaleString()}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={r.status} />
                {(NEXT[r.status] || []).map((s) => (
                  <button
                    key={s}
                    disabled={busy}
                    onClick={() => advance(r, s)}
                    className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-parchment-dim hover:border-gold/40 hover:text-gold-soft"
                  >
                    {s.replaceAll('_', ' ').toLowerCase()}
                  </button>
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
