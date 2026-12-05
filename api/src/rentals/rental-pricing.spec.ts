import { describe, expect, it } from 'vitest';
import { calculateDays, calculateTotalCost } from './rental-pricing.js';

const RATE = 28000;

describe('calculateDays', () => {
  it('counts a 3-day span as 3 days', () => {
    expect(calculateDays(new Date('2026-12-10'), new Date('2026-12-13'))).toBe(3);
  });
  it('treats same-day collection and return as 1 day, not 0', () => {
    expect(calculateDays(new Date('2026-12-10'), new Date('2026-12-10'))).toBe(1);
  });
  it('counts a single overnight as 1 day', () => {
    expect(calculateDays(new Date('2026-12-10'), new Date('2026-12-11'))).toBe(1);
  });
  it('rounds a partial day up, never down', () => {
    expect(calculateDays(new Date('2026-12-10T08:00:00Z'), new Date('2026-12-12T09:00:00Z'))).toBe(3);
  });
  it('never returns 0 or a negative, even if the range is inverted', () => {
    expect(calculateDays(new Date('2026-12-13'), new Date('2026-12-10'))).toBe(1);
  });
});

describe('calculateTotalCost', () => {
  it('multiplies rate by units by days', () => {
    expect(calculateTotalCost(RATE, 1, 3)).toBe(84000);
  });
  it('scales with units', () => {
    expect(calculateTotalCost(RATE, 3, 2)).toBe(168000);
  });
  it('is zero-cost for zero days, so a bad input cannot invent a charge', () => {
    expect(calculateTotalCost(RATE, 1, 0)).toBe(0);
  });
  it('handles a large fleet rental without losing precision', () => {
    expect(calculateTotalCost(55000, 12, 30)).toBe(19800000);
  });
});
