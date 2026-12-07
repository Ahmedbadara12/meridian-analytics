import { describe, expect, it } from 'vitest';
import { CHANNELS, SEGMENTS, addDays, campaignSeed, cellFor, daysBetween, isoDate, parseIso } from './dataset';
import { deltaRatio, formatCompactCurrency, formatPercent, metricValue } from '../format';

describe('seeded dataset', () => {
  it('returns the same cell for the same date, channel and segment', () => {
    const first = cellFor('2026-05-04', 'paid', 'midmarket');
    const second = cellFor('2026-05-04', 'paid', 'midmarket');
    expect(second).toEqual(first);
    expect(first.orders).toBeGreaterThan(0);
    expect(first.revenue).toBeGreaterThan(first.orders);
  });

  it('keeps different days independent', () => {
    const a = cellFor('2026-05-04', 'email', 'consumer');
    const b = cellFor('2026-05-05', 'email', 'consumer');
    expect(a.revenue).not.toEqual(b.revenue);
  });

  it('builds a campaign per channel and segment with stable numbers', () => {
    const today = parseIso('2026-12-07');
    const seed = campaignSeed('social', 'enterprise', today);
    expect(seed.name).toContain('Enterprise');
    expect(campaignSeed('social', 'enterprise', today)).toEqual(seed);
    expect(seed.roas).toBeGreaterThan(1);
    expect(CHANNELS).toHaveLength(7);
    expect(SEGMENTS).toHaveLength(4);
  });

  it('counts days across a month boundary', () => {
    expect(daysBetween(parseIso('2026-01-30'), parseIso('2026-02-02'))).toBe(3);
    expect(isoDate(addDays(parseIso('2026-12-31'), 1))).toBe('2027-01-01');
  });
});

describe('formatting', () => {
  it('derives the four headline metrics from totals', () => {
    const totals = { sessions: 1000, orders: 40, revenue: 8000, newCustomers: 12 };
    expect(metricValue(totals, 'conversion')).toBeCloseTo(0.04);
    expect(metricValue(totals, 'aov')).toBe(200);
  });

  it('handles a zero previous period', () => {
    expect(deltaRatio(10, 0)).toBe(1);
    expect(deltaRatio(0, 0)).toBe(0);
  });

  it('formats compact currency and percentages', () => {
    expect(formatCompactCurrency(1_240_000)).toBe('$1.2M');
    expect(formatCompactCurrency(12_400)).toBe('$12.4k');
    expect(formatPercent(0.0289, 2)).toBe('2.89%');
  });
});
