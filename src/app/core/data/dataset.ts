import { CampaignStatus, Channel, ChannelId, DayCell, Segment, SegmentId } from '../models';
import { between, hash32, pick, seeded } from '../random';

export const CHANNELS: Channel[] = [
  { id: 'organic', label: 'Organic search', short: 'Organic', color: '#4f46e5' },
  { id: 'paid', label: 'Paid search', short: 'Paid', color: '#0ea5e9' },
  { id: 'social', label: 'Social', short: 'Social', color: '#f97316' },
  { id: 'email', label: 'Email', short: 'Email', color: '#10b981' },
  { id: 'direct', label: 'Direct', short: 'Direct', color: '#8b5cf6' },
  { id: 'referral', label: 'Referral', short: 'Referral', color: '#ec4899' },
  { id: 'affiliate', label: 'Affiliate', short: 'Affiliate', color: '#64748b' },
];

export const SEGMENTS: Segment[] = [
  { id: 'enterprise', label: 'Enterprise' },
  { id: 'midmarket', label: 'Mid-market' },
  { id: 'smb', label: 'Small business' },
  { id: 'consumer', label: 'Consumer' },
];

/** How far back the generated history goes: a 12 month range plus a year-over-year comparison. */
export const HISTORY_DAYS = 800;

const DAY_MS = 86_400_000;

export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function addDays(date: Date, amount: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + amount);
}

export function isoDate(date: Date): string {
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function parseIso(value: string): Date {
  const parts = value.split('-').map(Number);
  return new Date(parts[0] ?? 2026, (parts[1] ?? 1) - 1, parts[2] ?? 1);
}

export function daysBetween(from: Date, to: Date): number {
  return Math.round((startOfDay(to).getTime() - startOfDay(from).getTime()) / DAY_MS);
}

export function channelMeta(id: ChannelId): Channel {
  return CHANNELS.find((channel) => channel.id === id) ?? CHANNELS[0]!;
}

export function segmentLabel(id: SegmentId): string {
  return SEGMENTS.find((segment) => segment.id === id)?.label ?? id;
}

interface ChannelTraits {
  sessions: number;
  conversion: number;
  aov: number;
}

const CHANNEL_TRAITS: Record<ChannelId, ChannelTraits> = {
  organic: { sessions: 2150, conversion: 0.031, aov: 148 },
  paid: { sessions: 1680, conversion: 0.024, aov: 132 },
  social: { sessions: 1480, conversion: 0.014, aov: 96 },
  email: { sessions: 990, conversion: 0.045, aov: 168 },
  direct: { sessions: 780, conversion: 0.038, aov: 156 },
  referral: { sessions: 440, conversion: 0.028, aov: 121 },
  affiliate: { sessions: 310, conversion: 0.021, aov: 88 },
};

interface SegmentTraits {
  share: number;
  conversion: number;
  aov: number;
  newCustomerRate: number;
}

const SEGMENT_TRAITS: Record<SegmentId, SegmentTraits> = {
  enterprise: { share: 0.16, conversion: 0.62, aov: 3.4, newCustomerRate: 0.32 },
  midmarket: { share: 0.24, conversion: 0.88, aov: 1.9, newCustomerRate: 0.45 },
  smb: { share: 0.29, conversion: 1.1, aov: 1.15, newCustomerRate: 0.52 },
  consumer: { share: 0.31, conversion: 1.26, aov: 0.72, newCustomerRate: 0.63 },
};

const WEEKDAY_FACTOR = [0.74, 1.05, 1.08, 1.05, 1.02, 0.95, 0.79];

const cellCache = new Map<string, DayCell>();

/**
 * One deterministic day/channel/segment cell. The key is the calendar date, so a given day always
 * reports the same numbers, no matter when the dashboard is opened or how it is filtered.
 */
export function cellFor(date: string, channel: ChannelId, segment: SegmentId): DayCell {
  const key = `${date}|${channel}|${segment}`;
  const cached = cellCache.get(key);
  if (cached) {
    return cached;
  }

  const random = seeded(hash32(key));
  const parsed = parseIso(date);
  const dayOfYear = daysBetween(new Date(parsed.getFullYear(), 0, 1), parsed) + 1;
  const epochDays = Math.floor(parsed.getTime() / DAY_MS);

  const weekday = WEEKDAY_FACTOR[parsed.getDay()] ?? 1;
  const growth = 1 + 0.0005 * (epochDays - 20000);
  const season =
    1 +
    0.07 * Math.sin((2 * Math.PI * (dayOfYear - 40)) / 365) +
    0.025 * Math.sin((2 * Math.PI * (dayOfYear - 12)) / 91);
  const noise = 0.87 + 0.26 * random();

  const channelTraits = CHANNEL_TRAITS[channel];
  const segmentTraits = SEGMENT_TRAITS[segment];

  const sessions = Math.max(
    1,
    Math.round(channelTraits.sessions * segmentTraits.share * weekday * growth * season * noise),
  );
  const conversion = channelTraits.conversion * segmentTraits.conversion * (0.83 + 0.34 * random());
  const orders = Math.round(sessions * conversion);
  const aov = channelTraits.aov * segmentTraits.aov * (0.9 + 0.2 * random());
  const revenue = Math.round(orders * aov);
  const newCustomers = Math.round(
    orders * segmentTraits.newCustomerRate * (0.85 + 0.3 * random()),
  );

  const cell: DayCell = { date, sessions, orders, revenue, newCustomers };
  cellCache.set(key, cell);
  return cell;
}

const CAMPAIGN_TITLES: Record<ChannelId, string[]> = {
  organic: ['Editorial hub', 'Comparison pages', 'Docs and templates'],
  paid: ['Brand search', 'Non-brand search', 'Competitor conquest'],
  social: ['Creator program', 'Short-form video', 'Community launch'],
  email: ['Lifecycle flows', 'Weekly digest', 'Win-back series'],
  direct: ['Brand demand', 'Retargeting holdout', 'App install push'],
  referral: ['Partner roundup', 'Integration marketplace', 'Customer referrals'],
  affiliate: ['Affiliate network', 'Deal partners', 'Coupon publishers'],
};

const CAMPAIGN_STATUSES: CampaignStatus[] = ['active', 'active', 'active', 'learning', 'paused'];

export interface CampaignSeed {
  id: string;
  channel: ChannelId;
  segment: SegmentId;
  name: string;
  status: CampaignStatus;
  startedOn: string;
  roas: number;
  ctr: number;
  cpc: number;
}

export function campaignSeed(channel: ChannelId, segment: SegmentId, today: Date): CampaignSeed {
  const key = `campaign|${channel}|${segment}`;
  const offset = Math.round(between(`${key}|start`, 45, 640));
  return {
    id: `CMP-${(hash32(key) % 90000 + 10000).toString()}`,
    channel,
    segment,
    name: `${pick(key, CAMPAIGN_TITLES[channel])} · ${segmentLabel(segment)}`,
    status: pick(`${key}|status`, CAMPAIGN_STATUSES),
    startedOn: isoDate(addDays(today, -offset)),
    roas: Number(between(`${key}|roas`, 1.4, 6.4).toFixed(2)),
    ctr: between(`${key}|ctr`, 0.008, 0.031),
    cpc: between(`${key}|cpc`, 0.42, 3.9),
  };
}

/** Deterministic note shown in the row detail panel. */
export function campaignNote(channel: ChannelId, segment: SegmentId): string {
  const key = `note|${channel}|${segment}`;
  const opening = pick(`${key}|a`, [
    'Steady contribution with the lowest cost per order in the account.',
    'Scaling well since the last creative refresh; watch frequency.',
    'Underperforming the segment benchmark on conversion rate.',
    'Best revenue per session of any campaign in this segment.',
    'Budget capped for most of the range, so demand is being left on the table.',
  ]);
  const closing = pick(`${key}|b`, [
    'Next step: shift 10 percent of budget from the weakest ad set.',
    'Next step: test a shorter landing page against the current control.',
    'Next step: hold spend flat and re-check in two weeks.',
    'Next step: expand to two more markets once CPA holds.',
  ]);
  return `${opening} ${closing}`;
}
