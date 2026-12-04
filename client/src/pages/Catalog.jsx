import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api.js';
import EquipmentCard from '../components/EquipmentCard.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const COUNTIES = [
  'Nairobi', 'Kiambu', 'Machakos', 'Kajiado', 'Nakuru', 'Mombasa', 'Kisumu', 'Uasin Gishu',
];

export default function Catalog() {
  const { user } = useAuth();
  const navigate = useNavigate();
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
  const [shortlistIds, setShortlistIds] = useState([]);

  useEffect(() => {
    if (!user) {
      setShortlistIds([]);
      return;
    }
    api('/shortlist/me', { auth: true })
      .then((result) => {
        const entries = Array.isArray(result) ? result : result?.data ?? [];
        setShortlistIds(
          entries.map((entry) =>
            String(entry.equipment?.id ?? entry.equipmentId ?? entry.id),
          ),
        );
      })
      .catch(() => {});
  }, [user]);

  async function toggleShortlist(item) {
    if (!user) {
      navigate('/login');
      return;
    }
    const isSaved = shortlistIds.includes(String(item.id));
    if (isSaved) {
      await api(`/shortlist/${item.id}`, { method: 'DELETE', auth: true });
      setShortlistIds((current) => current.filter((id) => id !== String(item.id)));
    } else {
      await api(`/shortlist/${item.id}`, { method: 'POST', auth: true });
      setShortlistIds((current) => [...current, String(item.id)]);
    }
  }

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
      <section className="relative isolate overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-ground-soft via-ground-soft to-ground-deep">
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 opacity-40"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 20%, rgba(212,175,55,0.22), transparent 45%), radial-gradient(circle at 80% 70%, rgba(212,175,55,0.12), transparent 50%)',
          }}
        />
        <div className="max-w-2xl px-6 py-14 sm:px-10 sm:py-20">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-soft">
            Zana za ujenzi, pamoja
          </p>
          <h1 className="mt-4 text-4xl leading-tight text-parchment sm:text-5xl">
            The right equipment for every build
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-parchment-dim sm:text-base">
            Find construction equipment for hire from owners across Kenya — from
            a spirit level to an excavator.
          </p>
          <a
            href="#equipment-list"
            className="mt-7 inline-flex rounded-lg bg-gold px-5 py-3 text-sm font-semibold text-ground-deep transition hover:bg-gold-soft"
          >
            Explore equipment
          </a>
        </div>
      </section>

      <div id="equipment-list" className="mt-10 flex flex-wrap items-end justify-between gap-4 scroll-mt-24">
        <div>
          <h2 className="text-3xl text-parchment">Equipment</h2>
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
            <EquipmentCard
              key={item.id}
              item={item}
              shortlisted={shortlistIds.includes(String(item.id))}
              onShortlistToggle={user ? toggleShortlist : undefined}
            />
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
