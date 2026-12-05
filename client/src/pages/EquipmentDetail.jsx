
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import ReviewForm from '../components/ReviewForm.jsx';

// Parse YYYY-MM-DD as a local date to avoid UTC timezone shifts.
function parseLocalDate(value) {
  if (!value) return null;

  const [year, month, day] = String(value)
    .slice(0, 10)
    .split('-')
    .map(Number);

  if (!year || !month || !day) return null;

  const date = new Date(year, month - 1, day);

  return Number.isNaN(date.getTime()) ? null : date;
}

function isoDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function addDays(date, amount) {
  const result = new Date(date);
  result.setDate(result.getDate() + amount);
  return result;
}

function dateOrdinal(value) {
  const [year, month, day] = value.split('-').map(Number);
  return Date.UTC(year, month - 1, day);
}

function differenceInDays(start, end) {
  return (dateOrdinal(end) - dateOrdinal(start)) / 86400000;
}

/**
 * Monthly availability calendar.
 *
 * Booked dates are derived from the API's booked-dates endpoint.
 * Selecting an available date updates the booking form.
 */
function AvailabilityCalendar({
  ranges,
  startDate,
  endDate,
  onSelectDate,
}) {
  const today = isoDate(new Date());

  const [calendarMonth, setCalendarMonth] = useState(() => {
    const date = new Date();
    return new Date(date.getFullYear(), date.getMonth(), 1);
  });

  const bookedDates = useMemo(() => {
    const booked = new Set();

    for (const range of ranges ?? []) {
      let current = parseLocalDate(range.startDate);
      const end = parseLocalDate(range.endDate);

      if (!current || !end || current > end) continue;

      while (current <= end) {
        booked.add(isoDate(current));
        current = addDays(current, 1);
      }
    }

    return booked;
  }, [ranges]);

  const calendarDays = useMemo(() => {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();

    const firstDay = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    // Monday-first calendar.
    const leadingDays = (firstDay.getDay() + 6) % 7;

    const totalCells =
      Math.ceil((leadingDays + daysInMonth) / 7) * 7;

    return Array.from({ length: totalCells }, (_, index) => {
      const dayNumber = index - leadingDays + 1;

      if (dayNumber < 1 || dayNumber > daysInMonth) {
        return null;
      }

      const date = isoDate(new Date(year, month, dayNumber));

      return {
        date,
        dayNumber,
        booked: bookedDates.has(date),
        isToday: date === today,
        isPast: date < today,
        isSelected: date === startDate || date === endDate,
        inSelectedRange:
          date > startDate && date < endDate,
      };
    });
  }, [calendarMonth, bookedDates, today, startDate, endDate]);

  const monthLabel = calendarMonth.toLocaleDateString('en', {
    month: 'long',
    year: 'numeric',
  });

  function changeMonth(amount) {
    setCalendarMonth(
      (current) =>
        new Date(
          current.getFullYear(),
          current.getMonth() + amount,
          1,
        ),
    );
  }

  function isBlockedByExistingBooking(date) {
    if (!startDate || date <= startDate) return false;

    let current = parseLocalDate(startDate);
    const end = parseLocalDate(date);

    while (current && current <= end) {
      if (bookedDates.has(isoDate(current))) {
        return true;
      }

      current = addDays(current, 1);
    }

    return false;
  }

  function handleDateClick(day) {
    if (
      !day ||
      day.isPast ||
      day.booked ||
      isBlockedByExistingBooking(day.date)
    ) {
      return;
    }

    onSelectDate(day.date);
  }

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-wide text-parchment-dim">
            Availability
          </p>
          <h3 className="mt-1 text-lg font-semibold text-parchment">
            {monthLabel}
          </h3>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => changeMonth(-1)}
            aria-label="Previous month"
            className="grid h-9 w-9 place-items-center rounded-lg border border-white/10 text-parchment transition hover:border-gold/50 hover:text-gold"
          >
            ←
          </button>

          <button
            type="button"
            onClick={() => changeMonth(1)}
            aria-label="Next month"
            className="grid h-9 w-9 place-items-center rounded-lg border border-white/10 text-parchment transition hover:border-gold/50 hover:text-gold"
          >
            →
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1">
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(
          (day) => (
            <div
              key={day}
              className="py-2 text-center text-[10px] font-medium uppercase tracking-wide text-parchment-dim"
            >
              {day}
            </div>
          ),
        )}

        {calendarDays.map((day, index) => {
          if (!day) {
            return <div key={`empty-${index}`} />;
          }

          const blockedByBooking =
            isBlockedByExistingBooking(day.date);

          const disabled =
            day.isPast || day.booked || blockedByBooking;

          let dateClasses =
            'relative grid aspect-square place-items-center rounded-lg text-sm transition ';

          if (day.booked) {
            dateClasses +=
              'cursor-not-allowed bg-rose-400/20 text-rose-300 line-through';
          } else if (day.isPast) {
            dateClasses +=
              'cursor-not-allowed text-parchment-dim/30';
          } else if (blockedByBooking) {
            dateClasses +=
              'cursor-not-allowed bg-white/5 text-parchment-dim/40';
          } else if (day.isSelected) {
            dateClasses +=
              'bg-gold font-semibold text-ground-deep';
          } else if (day.inSelectedRange) {
            dateClasses +=
              'bg-gold/15 text-gold-soft';
          } else {
            dateClasses +=
              'bg-emerald-400/10 text-emerald-200 hover:bg-emerald-400/20';
          }

          if (day.isToday && !day.isSelected) {
            dateClasses += ' ring-1 ring-gold/70';
          }

          let title = `${day.date} — available`;

          if (day.booked) {
            title = `${day.date} — booked`;
          } else if (day.isPast) {
            title = `${day.date} — past date`;
          } else if (blockedByBooking) {
            title = `${day.date} — selected range crosses a booked date`;
          }

          return (
            <button
              key={day.date}
              type="button"
              disabled={disabled}
              onClick={() => handleDateClick(day)}
              title={title}
              aria-label={title}
              aria-pressed={day.isSelected}
              className={dateClasses}
            >
              {day.dayNumber}

              {day.isToday && (
                <span className="absolute bottom-1 h-1 w-1 rounded-full bg-current" />
              )}
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs text-parchment-dim">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded bg-emerald-400/30" />
          Available
        </span>

        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded bg-rose-400/50" />
          Booked
        </span>

        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded bg-gold" />
          Selected
        </span>

        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full ring-1 ring-gold" />
          Today
        </span>
      </div>

      <p className="mt-3 text-xs text-parchment-dim">
        Select an available date to set your rental dates. The server
        confirms final availability when you submit a request.
      </p>
    </div>
  );
}

export default function EquipmentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [item, setItem] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [ranges, setRanges] = useState([]);
  const [error, setError] = useState('');

  const today = isoDate(new Date());

  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(
    isoDate(addDays(new Date(), 2)),
  );

  const [units, setUnits] = useState(1);
  const [booking, setBooking] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const [booked, setBooked] = useState(null);

  useEffect(() => {
    let active = true;

    setItem(null);
    setReviews([]);
    setRanges([]);
    setError('');

    api(`/equipment/${id}`)
      .then((data) => {
        if (active) setItem(data);
      })
      .catch((err) => {
        if (active) setError(err.message);
      });

    api(`/equipment/${id}/reviews`)
      .then((data) => {
        if (active) setReviews(data);
      })
      .catch(() => {});

    api(`/equipment/${id}/booked-dates`)
      .then((data) => {
        if (active) setRanges(data);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [id]);

  const days = Math.max(
    1,
    differenceInDays(startDate, endDate),
  );

  const estimate = item
    ? item.ratePerDay * units * days
    : 0;

  function selectCalendarDate(date) {
    if (date <= startDate) {
      setStartDate(date);
      setEndDate(date);
    } else {
      setEndDate(date);
    }

    setBookingError('');
  }

  async function book(e) {
    e.preventDefault();

    setBookingError('');
    setBooked(null);

    if (endDate < startDate) {
      setBookingError('The end date cannot be before the start date.');
      return;
    }

    if (units < 1 || units > item.totalUnits) {
      setBookingError(
        `Please select between 1 and ${item.totalUnits} units.`,
      );
      return;
    }

    setBooking(true);

    try {
      const rental = await api('/rentals', {
        method: 'POST',
        auth: true,
        body: {
          equipmentId: Number(id),
          units,
          startDate,
          endDate,
        },
      });

      setBooked(rental);

      api(`/equipment/${id}/booked-dates`)
        .then(setRanges)
        .catch(() => {});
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
    return (
      <p className="py-16 text-center text-parchment-dim">
        Loading…
      </p>
    );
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

          <h1 className="mt-6 text-3xl text-parchment">
            {item.title}
          </h1>

          <p className="mt-2 text-parchment-dim">
            {item.county}
            {item.category?.name
              ? ` · ${item.category.name}`
              : ''}{' '}
            · {item.condition?.toLowerCase()} condition
          </p>

          {item.description && (
            <p className="mt-4 leading-relaxed text-parchment-dim">
              {item.description}
            </p>
          )}

          <div className="mt-6 rounded-xl border border-white/10 bg-white/5 p-4">
            <AvailabilityCalendar
              ranges={ranges}
              startDate={startDate}
              endDate={endDate}
              onSelectDate={selectCalendarDate}
            />
          </div>

          <div className="mt-6">
            <h2 className="text-xl text-parchment">
              Reviews{' '}
              <span className="text-sm text-parchment-dim">
                ({reviews.length})
              </span>
            </h2>
            <ReviewForm
              equipmentId={Number(id)}
              onPosted={(review) => {
                setReviews((prev) => [review, ...prev]);
                api(`/equipment/${id}`).then(setItem).catch(() => {});
              }}
            />

            {reviews.length === 0 ? (
              <p className="mt-3 text-sm text-parchment-dim">
                No reviews yet. They can only be left after a
                completed rental.
              </p>
            ) : (
              <ul className="mt-4 space-y-3">
                {reviews.map((review) => (
                  <li
                    key={review.id}
                    className="rounded-lg border border-white/10 bg-white/5 p-4"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-sm text-parchment">
                        {review.author?.name}
                      </p>

                      <p className="text-gold-soft">
                        {'★'.repeat(review.rating)}
                        <span className="text-white/15">
                          {'★'.repeat(5 - review.rating)}
                        </span>
                      </p>
                    </div>

                    {review.comment && (
                      <p className="mt-2 text-sm text-parchment-dim">
                        {review.comment}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <aside className="h-fit rounded-xl border border-white/10 bg-white/5 p-5 lg:sticky lg:top-20">
          <p className="text-gold">
            <span className="text-3xl font-semibold">
              KES {item.ratePerDay.toLocaleString()}
            </span>
            <span className="text-sm text-parchment-dim">
              {' '}
              /day
            </span>
          </p>

          <p className="mt-1 text-sm text-parchment-dim">
            {item.availableUnits} of {item.totalUnits} available
          </p>

          {booked ? (
            <div className="mt-5 rounded-lg border border-emerald-400/30 bg-emerald-400/10 p-4">
              <p className="font-semibold text-emerald-300">
                Rental requested
              </p>

              <p className="mt-1 text-sm text-emerald-200/80">
                Total KES {booked.totalCost.toLocaleString()} ·
                waiting for approval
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
                    onChange={(e) => {
                      const value = e.target.value;
                      setStartDate(value);

                      if (value > endDate) {
                        setEndDate(value);
                      }

                      setBookingError('');
                    }}
                    className={field}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs text-parchment-dim">
                    To
                  </label>

                  <input
                    type="date"
                    value={endDate}
                    min={startDate}
                    onChange={(e) => {
                      setEndDate(e.target.value);
                      setBookingError('');
                    }}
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
                  onChange={(e) =>
                    setUnits(Number(e.target.value))
                  }
                  className={field}
                />
              </div>

              <div className="flex items-center justify-between border-t border-white/10 pt-3 text-sm">
                <span className="text-parchment-dim">
                  {days} day{days === 1 ? '' : 's'} × {units}{' '}
                  unit{units === 1 ? '' : 's'}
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
                {booking
                  ? 'Requesting…'
                  : 'Request this equipment'}
              </button>

              <p className="text-center text-xs text-parchment-dim">
                The final total and availability are confirmed by
                the server.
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
