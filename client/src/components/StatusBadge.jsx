const STYLES = {
  REQUESTED: 'bg-amber-400/15 text-amber-300 border-amber-400/30',
  APPROVED: 'bg-emerald-400/15 text-emerald-300 border-emerald-400/30',
  OUT_FOR_DELIVERY: 'bg-sky-400/15 text-sky-300 border-sky-400/30',
  DELIVERED: 'bg-indigo-400/15 text-indigo-300 border-indigo-400/30',
  RETURNED: 'bg-white/10 text-parchment-dim border-white/20',
  CANCELLED: 'bg-rose-400/15 text-rose-300 border-rose-400/30',
  PENDING: 'bg-amber-400/15 text-amber-300 border-amber-400/30',
  REJECTED: 'bg-rose-400/15 text-rose-300 border-rose-400/30',
};

export default function StatusBadge({ status }) {
  const cls = STYLES[status] || 'bg-white/10 text-parchment-dim border-white/20';
  return (
    <span
      className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-medium ${cls}`}
    >
      {status.replaceAll('_', ' ').toLowerCase()}
    </span>
  );
}
