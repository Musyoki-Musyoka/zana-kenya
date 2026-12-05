const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** Inclusive day count, minimum 1. 10 Dec -> 13 Dec is 3 days. */
export function calculateDays(start: Date, end: Date): number {
  return Math.max(1, Math.ceil((end.getTime() - start.getTime()) / MS_PER_DAY));
}

/** rate x units x days. The server calls this; the client never does. */
export function calculateTotalCost(
  ratePerDay: number,
  units: number,
  days: number,
): number {
  return ratePerDay * units * days;
}
