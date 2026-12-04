import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import EquipmentCard from '../components/EquipmentCard.jsx';

function shortlistEquipment(result) {
  const entries = Array.isArray(result) ? result : result?.data ?? [];
  return entries.map((entry) => entry.equipment ?? entry);
}

export default function Shortlist() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/shortlist/me', { auth: true })
      .then((result) => setItems(shortlistEquipment(result)))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  async function removeFromShortlist(item) {
    await api(`/shortlist/${item.id}`, { method: 'DELETE', auth: true });
    setItems((current) => current.filter((saved) => String(saved.id) !== String(item.id)));
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-4xl text-parchment">My shortlist</h1>
      <p className="mt-1 text-parchment-dim">Equipment you have saved for later.</p>

      {error && (
        <p role="alert" className="mt-6 rounded-lg border border-rose-400/30 bg-rose-400/10 px-3 py-2 text-sm text-rose-300">
          {error}
        </p>
      )}

      {loading ? (
        <p className="mt-12 text-center text-parchment-dim">Loading…</p>
      ) : items.length === 0 ? (
        <div className="mt-10 rounded-xl border border-white/10 bg-white/5 p-10 text-center">
          <p className="font-display text-xl text-parchment">Your shortlist is empty</p>
          <p className="mt-2 text-sm text-parchment-dim">Tap a heart on equipment to save it here.</p>
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <EquipmentCard
              key={item.id}
              item={item}
              shortlisted
              onShortlistToggle={removeFromShortlist}
            />
          ))}
        </div>
      )}
    </div>
  );
}
