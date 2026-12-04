import { Link } from 'react-router-dom';
import { useState } from 'react';

function Placeholder({ title }) {
  const initials = title
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('');
  return (
    <div className="grid h-44 w-full place-items-center bg-gradient-to-br from-ground-soft to-ground-deep">
      <span className="font-display text-4xl text-gold/40">{initials}</span>
    </div>
  );
}

export default function EquipmentCard({ item, shortlisted = false, onShortlistToggle }) {
  const [savingShortlist, setSavingShortlist] = useState(false);
  const [shortlistError, setShortlistError] = useState('');

  async function toggleShortlist(e) {
    e.preventDefault();
    e.stopPropagation();
    if (!onShortlistToggle || savingShortlist) return;
    setSavingShortlist(true);
    setShortlistError('');
    try {
      await onShortlistToggle(item);
    } catch (err) {
      setShortlistError(err.message);
    } finally {
      setSavingShortlist(false);
    }
  }

  return (
    <article className="group relative overflow-hidden rounded-xl border border-white/10 bg-white/5 transition hover:border-gold/40 hover:bg-white/[0.07]">
      {onShortlistToggle && (
        <button
          type="button"
          onClick={toggleShortlist}
          disabled={savingShortlist}
          aria-label={shortlisted ? `Remove ${item.title} from shortlist` : `Add ${item.title} to shortlist`}
          aria-pressed={shortlisted}
          title={shortlisted ? 'Remove from shortlist' : 'Add to shortlist'}
          className="absolute right-3 top-3 z-10 grid h-10 w-10 place-items-center rounded-full border border-white/20 bg-ground-deep/85 text-xl text-parchment transition hover:border-gold/60 hover:text-rose-300 disabled:opacity-50"
        >
          <span aria-hidden="true">{shortlisted ? '♥' : '♡'}</span>
        </button>
      )}
      <Link to={`/equipment/${item.id}`} className="block">
        {item.imageUrl ? (
          <img
            src={item.imageUrl}
            alt={item.title}
            className="h-44 w-full object-cover"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
        ) : (
          <Placeholder title={item.title} />
        )}

        <div className="p-4">
          <h3 className="truncate font-display text-lg text-parchment group-hover:text-gold-soft">
            {item.title}
          </h3>
          <p className="mt-1 text-sm text-parchment-dim">
            {item.county}
            {item.category?.name ? ` · ${item.category.name}` : ''}
          </p>

          <div className="mt-3 flex items-end justify-between">
            <p className="text-gold">
              <span className="text-lg font-semibold">
                KES {item.ratePerDay?.toLocaleString()}
              </span>
              <span className="text-xs text-parchment-dim"> /day</span>
            </p>
            <p className="text-xs text-parchment-dim">
              {item.availableUnits}/{item.totalUnits} free
            </p>
          </div>

          {item.avgRating > 0 && (
            <p className="mt-2 text-xs text-gold-soft">
              ★ {item.avgRating.toFixed(1)}{' '}
              <span className="text-parchment-dim">
                ({item.reviewCount} review{item.reviewCount === 1 ? '' : 's'})
              </span>
            </p>
          )}
        </div>
      </Link>
      {shortlistError && (
        <p role="alert" className="px-4 pb-3 text-xs text-rose-300">{shortlistError}</p>
      )}
    </article>
  );
}
