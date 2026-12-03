import { describe, expect, it } from 'vitest';
import { calculateLateFee } from './rentals.service.js';

const DAY = 24 * 60 * 60 * 1000;
const RATE = 28000;
const UNITS = 1;

const due = new Date('2026-12-13T00:00:00.000Z');

describe('calculateLateFee', () => {
  it('charges nothing when returned before the due date', () => {
    const returned = new Date(due.getTime() - 2 * DAY);
    expect(calculateLateFee(due, returned, RATE, UNITS)).toEqual({
      lateDays: 0,
      fineAmount: 0,
    });
  });

  it('charges nothing when returned earlier on the due day itself', () => {
    const returned = new Date(due.getTime() + 8 * 60 * 60 * 1000);
    expect(calculateLateFee(due, returned, RATE, UNITS).fineAmount).toBe(0);
  });

  it('charges one day for a one-day-late return', () => {
    const returned = new Date(due.getTime() + 1 * DAY);
    expect(calculateLateFee(due, returned, RATE, UNITS)).toEqual({
      lateDays: 1,
      fineAmount: 28000,
    });
  });

  it('charges per late day', () => {
    const returned = new Date(due.getTime() + 3 * DAY);
    const result = calculateLateFee(due, returned, RATE, UNITS);
    expect(result.lateDays).toBe(3);
    expect(result.fineAmount).toBe(84000);
  });

  it('multiplies by the number of units rented', () => {
    const returned = new Date(due.getTime() + 2 * DAY);
    const result = calculateLateFee(due, returned, RATE, 3);
    expect(result.fineAmount).toBe(168000);
  });

  it('never returns a negative fine', () => {
    const returned = new Date(due.getTime() - 30 * DAY);
    expect(calculateLateFee(due, returned, RATE, UNITS).fineAmount).toBe(0);
  });
});
