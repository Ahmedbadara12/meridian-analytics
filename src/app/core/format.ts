import { MetricId, Totals } from './models';

const integer = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const oneDecimal = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const twoDecimal = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatInt(value: number): string {
  return integer.format(Math.round(value));
}

export function formatCurrency(value: number, digits: 0 | 2 = 0): string {
  const body = digits === 2 ? twoDecimal.format(value) : integer.format(Math.round(value));
  return `$${body}`;
}

export function formatCompactCurrency(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 1_000_000) {
    return `$${oneDecimal.format(value / 1_000_000)}M`;
  }
  if (abs >= 1_000) {
    return `$${oneDecimal.format(value / 1_000)}k`;
  }
  return formatCurrency(value);
}

export function formatCompact(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 1_000_000) {
    return `${oneDecimal.format(value / 1_000_000)}M`;
  }
  if (abs >= 10_000) {
    return `${oneDecimal.format(value / 1_000)}k`;
  }
  return formatInt(value);
}

export function formatPercent(value: number, digits = 1): string {
  const pct = value * 100;
  const body =
    digits === 2
      ? twoDecimal.format(pct)
      : digits === 1
        ? oneDecimal.format(pct)
        : integer.format(pct);
  return `${body}%`;
}

export function formatRatio(value: number): string {
  return `${oneDecimal.format(value)}x`;
}

export function formatDelta(value: number): string {
  const pct = value * 100;
  const sign = pct > 0 ? '+' : pct < 0 ? '−' : '';
  const magnitude = Math.abs(pct);
  return `${sign}${magnitude >= 100 ? integer.format(magnitude) : oneDecimal.format(magnitude)}%`;
}

export interface MetricMeta {
  id: MetricId;
  label: string;
  short: string;
  kind: 'currency' | 'number' | 'percent';
  hint: string;
}

export const METRICS: MetricMeta[] = [
  { id: 'revenue', label: 'Revenue', short: 'Revenue', kind: 'currency', hint: 'Net of refunds' },
  { id: 'orders', label: 'Orders', short: 'Orders', kind: 'number', hint: 'Paid orders' },
  { id: 'sessions', label: 'Sessions', short: 'Sessions', kind: 'number', hint: 'Visits' },
  {
    id: 'conversion',
    label: 'Conversion rate',
    short: 'Conversion',
    kind: 'percent',
    hint: 'Orders per session',
  },
  { id: 'aov', label: 'Average order value', short: 'AOV', kind: 'currency', hint: 'Revenue per order' },
];

export function metricMeta(id: MetricId): MetricMeta {
  return METRICS.find((metric) => metric.id === id) ?? (METRICS[0] as MetricMeta);
}

export function metricValue(totals: Totals, id: MetricId): number {
  switch (id) {
    case 'revenue':
      return totals.revenue;
    case 'orders':
      return totals.orders;
    case 'sessions':
      return totals.sessions;
    case 'conversion':
      return totals.sessions > 0 ? totals.orders / totals.sessions : 0;
    case 'aov':
      return totals.orders > 0 ? totals.revenue / totals.orders : 0;
  }
}

export function formatMetric(value: number, id: MetricId, compact = false): string {
  switch (id) {
    case 'revenue':
      return compact ? formatCompactCurrency(value) : formatCurrency(value);
    case 'aov':
      return formatCurrency(value, 0);
    case 'orders':
    case 'sessions':
      return compact ? formatCompact(value) : formatInt(value);
    case 'conversion':
      return formatPercent(value, 2);
  }
}

export function deltaRatio(current: number, previous: number): number {
  if (previous === 0) {
    return current === 0 ? 0 : 1;
  }
  return (current - previous) / previous;
}

export function formatDateShort(date: Date): string {
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function formatDateLong(date: Date): string {
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatIsoInput(date: Date): string {
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}
