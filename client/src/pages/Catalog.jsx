import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import EquipmentCard from '../components/EquipmentCard.jsx';

const COUNTIES = [
  'Nairobi', 'Kiambu', 'Machakos', 'Kajiado', 'Nakuru', 'Mombasa', 'Kisumu', 'Uasin Gishu',
];

export default function Catalog() {
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [county, setCounty] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    api('/categories').then(setCategories).catch(() => {});
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(true);
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (categoryId) params.set('categoryId', categoryId);
      if (county) params.set('county', county);
      if (maxPrice) params.set('maxPrice', maxPrice);
      params.set('page', String(page));
      params.set('limit', '12');

      api(`/equipment?${params}`)
        .then((res) => {
          setItems(res.data);
          setMeta(res.meta);
          setError('');
        })
        .catch((err) => setError(err.message))
        .finally(() => setLoading(false));
    }, 300);

    return () => clearTimeout(timer);
  }, [search, categoryId, county, maxPrice, page]);

  const field =
    'rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-parchment outline-none focus:border-gold/60';

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl text-parchment">Equipment</h1>
          <p className="mt-1 text-parchment-dim">
            Zana za ujenzi, pamoja — construction equipment, shared.
          </p>
        </div>
        {meta && (
          <p className="text-sm text-parchment-dim">
            {meta.total} item{meta.total === 1 ? '' : 's'}
          </p>
        )}
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <input
          placeholder="Search equipment…"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          className={field}
        />
        <select
          value={categoryId}
          onChange={(e) => {
            setCategoryId(e.target.value);
            setPage(1);
          }}
          className={field}
        >
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          value={county}
          onChange={(e) => {
            setCounty(e.target.value);
            setPage(1);
          }}
          className={field}
        >
          <option value="">All counties</option>
          {COUNTIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <input
          type="number"
          placeholder="Max KES / day"
          value={maxPrice}
          onChange={(e) => {
            setMaxPrice(e.target.value);
            setPage(1);
          }}
          className={field}
        />
      </div>

      {error && (
        <p className="mt-6 rounded-lg border border-rose-400/30 bg-rose-400/10 px-3 py-2 text-sm text-rose-300">
          {error}
        </p>
      )}

      {loading ? (
        <p className="mt-12 text-center text-parchment-dim">Loading…</p>
      ) : items.length === 0 ? (
        <div className="mt-12 rounded-xl border border-white/10 bg-white/5 p-10 text-center">
          <p className="font-display text-xl text-parchment">Nothing here yet</p>
          <p className="mt-2 text-sm text-parchment-dim">
            Try a different search, or clear the filters.
          </p>
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <EquipmentCard key={item.id} item={item} />
          ))}
        </div>
      )}

      {meta && meta.totalPages > 1 && (
        <div className="mt-8 flex items-center justify-center gap-3">
          <button
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="rounded-lg border border-white/15 px-4 py-2 text-sm text-parchment-dim hover:border-gold/40 disabled:opacity-40"
          >
            Previous
          </button>
          <span className="text-sm text-parchment-dim">
            Page {meta.page} of {meta.totalPages}
          </span>
          <button
            disabled={page >= meta.totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="rounded-lg border border-white/15 px-4 py-2 text-sm text-parchment-dim hover:border-gold/40 disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
