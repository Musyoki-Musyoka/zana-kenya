import { Link } from 'react-router-dom';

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

export default function EquipmentCard({ item }) {
  return (
    <Link
      to={`/equipment/${item.id}`}
      className="group overflow-hidden rounded-xl border border-white/10 bg-white/5 transition hover:border-gold/40 hover:bg-white/[0.07]"
    >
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
  );
}
