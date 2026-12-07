export type ChannelId = 'organic' | 'paid' | 'social' | 'email' | 'direct' | 'referral' | 'affiliate';

export type SegmentId = 'enterprise' | 'midmarket' | 'smb' | 'consumer';

export type MetricId = 'revenue' | 'orders' | 'sessions' | 'conversion' | 'aov';

export type RangePresetId = '7d' | '30d' | '90d' | '12m' | 'custom';

export type CompareMode = 'previous' | 'year';

export type Granularity = 'day' | 'week' | 'month';

export type CampaignStatus = 'active' | 'paused' | 'learning';

export interface Channel {
  id: ChannelId;
  label: string;
  short: string;
  color: string;
}

export interface Segment {
  id: SegmentId;
  label: string;
}

/** One day of activity for a single channel and audience segment. */
export interface DayCell {
  date: string;
  sessions: number;
  orders: number;
  revenue: number;
  newCustomers: number;
}

export interface Totals {
  sessions: number;
  orders: number;
  revenue: number;
  newCustomers: number;
}

export interface DateRange {
  start: Date;
  end: Date;
  days: number;
}

export interface Bucket {
  key: string;
  label: string;
  fullLabel: string;
  start: Date;
  end: Date;
  days: number;
  totals: Totals;
}

export interface SeriesPoint {
  key: string;
  label: string;
  fullLabel: string;
  value: number;
  previous: number;
}

export interface Kpi {
  id: MetricId;
  label: string;
  hint: string;
  value: number;
  previous: number;
  delta: number;
  spark: number[];
}

export interface BreakdownRow {
  id: ChannelId;
  label: string;
  color: string;
  value: number;
  previous: number;
  delta: number;
  share: number;
  orders: number;
  sessions: number;
}

export type CampaignColumn =
  | 'name'
  | 'channel'
  | 'segment'
  | 'spend'
  | 'revenue'
  | 'roas'
  | 'orders'
  | 'conversion';

export interface Campaign {
  id: string;
  name: string;
  channel: ChannelId;
  channelLabel: string;
  channelColor: string;
  segment: SegmentId;
  segmentLabel: string;
  status: CampaignStatus;
  startedOn: string;
  spend: number;
  revenue: number;
  roas: number;
  sessions: number;
  orders: number;
  conversion: number;
  clicks: number;
  impressions: number;
  cpa: number;
  daily: number[];
  granularity: Granularity;
  note: string;
}

export interface SortState {
  column: CampaignColumn;
  direction: 'asc' | 'desc';
}
