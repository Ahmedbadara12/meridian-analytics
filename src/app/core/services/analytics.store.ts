import { computed, effect, Injectable, signal } from '@angular/core';
import {
  BreakdownRow,
  Bucket,
  Campaign,
  CampaignColumn,
  ChannelId,
  CompareMode,
  DateRange,
  Granularity,
  Kpi,
  MetricId,
  RangePresetId,
  SegmentId,
  SeriesPoint,
  SortState,
  Totals,
} from '../models';
import {
  CHANNELS,
  HISTORY_DAYS,
  SEGMENTS,
  addDays,
  campaignNote,
  campaignSeed,
  cellFor,
  daysBetween,
  isoDate,
  parseIso,
  segmentLabel,
  startOfDay,
} from '../data/dataset';
import {
  METRICS,
  deltaRatio,
  formatDateLong,
  formatDateShort,
  metricMeta,
  metricValue,
} from '../format';

export interface RangePreset {
  id: RangePresetId;
  label: string;
  days: number;
}

export const RANGE_PRESETS: RangePreset[] = [
  { id: '7d', label: '7D', days: 7 },
  { id: '30d', label: '30D', days: 30 },
  { id: '90d', label: '90D', days: 90 },
  { id: '12m', label: '12M', days: 365 },
  { id: 'custom', label: 'Custom', days: 0 },
];

const EMPTY_TOTALS: Totals = { sessions: 0, orders: 0, revenue: 0, newCustomers: 0 };
const PAGE_SIZE = 8;
const LOADING_MS = 320;

@Injectable({ providedIn: 'root' })
export class AnalyticsStore {
  private readonly today = startOfDay(new Date());

  readonly preset = signal<RangePresetId>('30d');
  readonly customStart = signal(isoDate(addDays(this.today, -29)));
  readonly customEnd = signal(isoDate(this.today));
  readonly selectedChannels = signal<ChannelId[]>(CHANNELS.map((channel) => channel.id));
  readonly selectedSegments = signal<SegmentId[]>(SEGMENTS.map((segment) => segment.id));
  readonly compare = signal<CompareMode>('previous');
  readonly metric = signal<MetricId>('revenue');

  readonly loading = signal(true);
  readonly search = signal('');
  readonly sort = signal<SortState>({ column: 'revenue', direction: 'desc' });
  readonly page = signal(0);
  readonly pageSize = PAGE_SIZE;
  readonly openRow = signal<string | null>(null);

  readonly channels = CHANNELS;
  readonly segments = SEGMENTS;
  readonly metrics = METRICS;
  readonly presets = RANGE_PRESETS;
  readonly maxDate = isoDate(this.today);
  readonly minDate = isoDate(addDays(this.today, -(HISTORY_DAYS - 2)));

  private readonly totalsCache = new Map<string, Totals>();
  private loadToken = 0;

  constructor() {
    effect(() => {
      // Anything that changes the query re-runs the "request", so the loading state is visible.
      this.range();
      this.selectedChannels();
      this.selectedSegments();
      this.compare();
      const token = ++this.loadToken;
      this.loading.set(true);
      setTimeout(() => {
        if (token === this.loadToken) {
          this.loading.set(false);
        }
      }, LOADING_MS);
    });
  }

  // ---------------------------------------------------------------- ranges

  readonly range = computed<DateRange>(() => {
    const preset = this.preset();
    if (preset === 'custom') {
      let start = parseIso(this.customStart());
      let end = parseIso(this.customEnd());
      if (Number.isNaN(start.getTime())) {
        start = addDays(this.today, -29);
      }
      if (Number.isNaN(end.getTime())) {
        end = this.today;
      }
      if (start > end) {
        [start, end] = [end, start];
      }
      const earliest = addDays(this.today, -(HISTORY_DAYS - 2));
      if (start < earliest) {
        start = earliest;
      }
      if (end > this.today) {
        end = this.today;
      }
      return { start, end, days: daysBetween(start, end) + 1 };
    }
    const days = RANGE_PRESETS.find((item) => item.id === preset)?.days ?? 30;
    return { start: addDays(this.today, -(days - 1)), end: this.today, days };
  });

  readonly previousRange = computed<DateRange>(() => {
    const range = this.range();
    const shift = this.compare() === 'year' ? 365 : range.days;
    return { start: addDays(range.start, -shift), end: addDays(range.end, -shift), days: range.days };
  });

  readonly rangeLabel = computed(
    () => `${formatDateLong(this.range().start)} to ${formatDateLong(this.range().end)}`,
  );

  readonly previousLabel = computed(
    () => `${formatDateLong(this.previousRange().start)} to ${formatDateLong(this.previousRange().end)}`,
  );

  readonly compareLabel = computed(() =>
    this.compare() === 'year' ? 'Same period last year' : 'Previous period',
  );

  readonly granularity = computed<Granularity>(() => {
    const days = this.range().days;
    if (days <= 45) {
      return 'day';
    }
    if (days <= 200) {
      return 'week';
    }
    return 'month';
  });

  readonly granularityLabel = computed(() => {
    const granularity = this.granularity();
    return granularity === 'day' ? 'Daily' : granularity === 'week' ? 'Weekly' : 'Monthly';
  });

  // ---------------------------------------------------------------- aggregation

  private sum(range: DateRange, channels: ChannelId[], segments: SegmentId[]): Totals {
    if (channels.length === 0 || segments.length === 0 || range.days <= 0) {
      return EMPTY_TOTALS;
    }
    const key = `${isoDate(range.start)}|${range.days}|${channels.join(',')}|${segments.join(',')}`;
    const cached = this.totalsCache.get(key);
    if (cached) {
      return cached;
    }
    let sessions = 0;
    let orders = 0;
    let revenue = 0;
    let newCustomers = 0;
    for (let offset = 0; offset < range.days; offset++) {
      const date = isoDate(addDays(range.start, offset));
      for (const channel of channels) {
        for (const segment of segments) {
          const cell = cellFor(date, channel, segment);
          sessions += cell.sessions;
          orders += cell.orders;
          revenue += cell.revenue;
          newCustomers += cell.newCustomers;
        }
      }
    }
    const totals: Totals = { sessions, orders, revenue, newCustomers };
    if (this.totalsCache.size > 4000) {
      this.totalsCache.clear();
    }
    this.totalsCache.set(key, totals);
    return totals;
  }

  readonly totals = computed(() =>
    this.sum(this.range(), this.selectedChannels(), this.selectedSegments()),
  );

  readonly previousTotals = computed(() =>
    this.sum(this.previousRange(), this.selectedChannels(), this.selectedSegments()),
  );

  private buckets(range: DateRange, granularity: Granularity): Bucket[] {
    const channels = this.selectedChannels();
    const segments = this.selectedSegments();
    const buckets: Bucket[] = [];

    if (granularity === 'month') {
      let cursor = new Date(range.start.getFullYear(), range.start.getMonth(), 1);
      while (cursor <= range.end) {
        const monthStart = cursor < range.start ? range.start : cursor;
        const monthEndCandidate = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0);
        const monthEnd = monthEndCandidate > range.end ? range.end : monthEndCandidate;
        const days = daysBetween(monthStart, monthEnd) + 1;
        buckets.push({
          key: isoDate(cursor),
          label: cursor.toLocaleDateString('en-US', { month: 'short' }),
          fullLabel: cursor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
          start: monthStart,
          end: monthEnd,
          days,
          totals: this.sum({ start: monthStart, end: monthEnd, days }, channels, segments),
        });
        cursor = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1);
      }
      return buckets;
    }

    const step = granularity === 'week' ? 7 : 1;
    for (let offset = 0; offset < range.days; offset += step) {
      const start = addDays(range.start, offset);
      const end = addDays(range.start, Math.min(offset + step - 1, range.days - 1));
      const days = daysBetween(start, end) + 1;
      buckets.push({
        key: isoDate(start),
        label: formatDateShort(start),
        fullLabel:
          granularity === 'week' ? `Week of ${formatDateLong(start)}` : formatDateLong(start),
        start,
        end,
        days,
        totals: this.sum({ start, end, days }, channels, segments),
      });
    }
    return buckets;
  }

  readonly bucketTotals = computed(() => this.buckets(this.range(), this.granularity()).map((bucket) => bucket.totals));

  readonly series = computed<SeriesPoint[]>(() => {
    const granularity = this.granularity();
    const current = this.buckets(this.range(), granularity);
    const previous = this.buckets(this.previousRange(), granularity);
    const metric = this.metric();
    return current.map((bucket, index) => ({
      key: bucket.key,
      label: bucket.label,
      fullLabel: bucket.fullLabel,
      value: metricValue(bucket.totals, metric),
      previous: metricValue(previous[index]?.totals ?? EMPTY_TOTALS, metric),
    }));
  });

  readonly seriesTotal = computed(() =>
    this.series().reduce((total, point) => total + point.value, 0),
  );

  readonly hasSeriesData = computed(() => this.series().some((point) => point.value > 0));

  // ---------------------------------------------------------------- KPI cards

  readonly kpis = computed<Kpi[]>(() => {
    const totals = this.totals();
    const previous = this.previousTotals();
    const buckets = this.bucketTotals();
    return METRICS.map((meta) => {
      const value = metricValue(totals, meta.id);
      const previousValue = metricValue(previous, meta.id);
      return {
        id: meta.id,
        label: meta.label,
        hint: meta.hint,
        value,
        previous: previousValue,
        delta: deltaRatio(value, previousValue),
        spark: buckets.map((bucket) => metricValue(bucket, meta.id)),
      };
    });
  });

  // ---------------------------------------------------------------- breakdown

  readonly breakdown = computed<BreakdownRow[]>(() => {
    const metric = this.metric();
    const segments = this.selectedSegments();
    const range = this.range();
    const previousRange = this.previousRange();
    const rows = this.selectedChannels().map((channel) => {
      const current = this.sum(range, [channel], segments);
      const previous = this.sum(previousRange, [channel], segments);
      const meta = CHANNELS.find((item) => item.id === channel);
      return {
        id: channel,
        label: meta?.label ?? channel,
        color: meta?.color ?? '#64748b',
        value: metricValue(current, metric),
        previous: metricValue(previous, metric),
        delta: deltaRatio(metricValue(current, metric), metricValue(previous, metric)),
        share: 0,
        orders: current.orders,
        sessions: current.sessions,
      };
    });
    const total = rows.reduce((sum, row) => sum + row.value, 0);
    return rows
      .map((row) => ({ ...row, share: total > 0 ? row.value / total : 0 }))
      .sort((a, b) => b.value - a.value);
  });

  readonly breakdownTotal = computed(() =>
    this.breakdown().reduce((sum, row) => sum + row.value, 0),
  );

  // ---------------------------------------------------------------- campaigns

  readonly campaigns = computed<Campaign[]>(() => {
    const range = this.range();
    const granularity = this.granularity();
    const channels = this.selectedChannels();
    const segments = this.selectedSegments();
    const campaigns: Campaign[] = [];
    const campaignBuckets = this.buckets(range, granularity);

    for (const channel of channels) {
      const meta = CHANNELS.find((item) => item.id === channel);
      for (const segment of segments) {
        const seed = campaignSeed(channel, segment, this.today);
        const totals = this.sum(range, [channel], [segment]);
        const revenue = totals.revenue;
        const spend = Math.round(revenue / seed.roas);
        const clicks = Math.round(totals.sessions * 1.08);
        const impressions = Math.round(clicks / seed.ctr);
        const orders = totals.orders;
        const daily = campaignBuckets.map(
          (bucket) =>
            this.sum(
              { start: bucket.start, end: bucket.end, days: bucket.days },
              [channel],
              [segment],
            ).revenue,
        );
        campaigns.push({
          id: seed.id,
          name: seed.name,
          channel,
          channelLabel: meta?.label ?? channel,
          channelColor: meta?.color ?? '#64748b',
          segment,
          segmentLabel: segmentLabel(segment),
          status: seed.status,
          startedOn: seed.startedOn,
          spend,
          revenue,
          roas: spend > 0 ? revenue / spend : 0,
          sessions: totals.sessions,
          orders,
          conversion: totals.sessions > 0 ? orders / totals.sessions : 0,
          clicks,
          impressions,
          cpa: orders > 0 ? spend / orders : 0,
          daily,
          granularity,
          note: campaignNote(channel, segment),
        } as Campaign);
      }
    }
    return campaigns;
  });

  readonly filteredCampaigns = computed<Campaign[]>(() => {
    const term = this.search().trim().toLowerCase();
    const list = this.campaigns();
    if (!term) {
      return list;
    }
    return list.filter((campaign) =>
      `${campaign.name} ${campaign.channelLabel} ${campaign.segmentLabel} ${campaign.id}`
        .toLowerCase()
        .includes(term),
    );
  });

  readonly sortedCampaigns = computed<Campaign[]>(() => {
    const { column, direction } = this.sort();
    const factor = direction === 'asc' ? 1 : -1;
    return [...this.filteredCampaigns()].sort((a, b) => {
      if (column === 'name' || column === 'channel' || column === 'segment') {
        const left = column === 'name' ? a.name : column === 'channel' ? a.channelLabel : a.segmentLabel;
        const right = column === 'name' ? b.name : column === 'channel' ? b.channelLabel : b.segmentLabel;
        return left.localeCompare(right) * factor;
      }
      return (a[column] - b[column]) * factor;
    });
  });

  readonly pageCount = computed(() =>
    Math.max(1, Math.ceil(this.sortedCampaigns().length / this.pageSize)),
  );

  readonly currentPage = computed(() => Math.min(this.page(), this.pageCount() - 1));

  readonly pagedCampaigns = computed(() => {
    const start = this.currentPage() * this.pageSize;
    return this.sortedCampaigns().slice(start, start + this.pageSize);
  });

  readonly pageStart = computed(() =>
    this.sortedCampaigns().length === 0 ? 0 : this.currentPage() * this.pageSize + 1,
  );

  readonly pageEnd = computed(() =>
    Math.min(this.sortedCampaigns().length, (this.currentPage() + 1) * this.pageSize),
  );

  readonly campaignCount = computed(() => this.sortedCampaigns().length);

  readonly activeFilterCount = computed(() => {
    let count = 0;
    if (this.selectedChannels().length !== CHANNELS.length) {
      count += 1;
    }
    if (this.selectedSegments().length !== SEGMENTS.length) {
      count += 1;
    }
    if (this.search().trim()) {
      count += 1;
    }
    return count;
  });

  readonly metricLabel = computed(() => metricMeta(this.metric()).label);

  // ---------------------------------------------------------------- actions

  setPreset(preset: RangePresetId): void {
    this.preset.set(preset);
    this.page.set(0);
  }

  setCustomStart(value: string): void {
    this.customStart.set(value);
    this.preset.set('custom');
    this.page.set(0);
  }

  setCustomEnd(value: string): void {
    this.customEnd.set(value);
    this.preset.set('custom');
    this.page.set(0);
  }

  setCompare(mode: CompareMode): void {
    this.compare.set(mode);
  }

  setMetric(metric: MetricId): void {
    this.metric.set(metric);
  }

  toggleChannel(channel: ChannelId): void {
    const current = this.selectedChannels();
    const next = current.includes(channel)
      ? current.filter((item) => item !== channel)
      : [...current, channel];
    this.selectedChannels.set(next);
    this.page.set(0);
  }

  toggleSegment(segment: SegmentId): void {
    const current = this.selectedSegments();
    const next = current.includes(segment)
      ? current.filter((item) => item !== segment)
      : [...current, segment];
    this.selectedSegments.set(next);
    this.page.set(0);
  }

  selectAllChannels(): void {
    this.selectedChannels.set(CHANNELS.map((channel) => channel.id));
    this.page.set(0);
  }

  selectAllSegments(): void {
    this.selectedSegments.set(SEGMENTS.map((segment) => segment.id));
    this.page.set(0);
  }

  setSearch(value: string): void {
    this.search.set(value);
    this.page.set(0);
  }

  setSort(column: CampaignColumn): void {
    const current = this.sort();
    if (current.column === column) {
      this.sort.set({ column, direction: current.direction === 'asc' ? 'desc' : 'asc' });
    } else {
      const defaultDirection = column === 'name' || column === 'channel' || column === 'segment' ? 'asc' : 'desc';
      this.sort.set({ column, direction: defaultDirection });
    }
    this.page.set(0);
  }

  setPage(page: number): void {
    this.page.set(Math.max(0, Math.min(page, this.pageCount() - 1)));
    this.openRow.set(null);
  }

  nextPage(): void {
    this.setPage(this.currentPage() + 1);
  }

  previousPage(): void {
    this.setPage(this.currentPage() - 1);
  }

  toggleRow(id: string): void {
    this.openRow.set(this.openRow() === id ? null : id);
  }

  resetFilters(): void {
    this.selectedChannels.set(CHANNELS.map((channel) => channel.id));
    this.selectedSegments.set(SEGMENTS.map((segment) => segment.id));
    this.search.set('');
    this.preset.set('30d');
    this.page.set(0);
    this.openRow.set(null);
  }

  /** The current table selection as CSV, ready to download. */
  toCsv(): string {
    const header = [
      'Campaign',
      'Campaign ID',
      'Channel',
      'Segment',
      'Status',
      'Started',
      'Spend',
      'Revenue',
      'ROAS',
      'Sessions',
      'Orders',
      'Conversion',
      'CPA',
    ];
    const rows = this.sortedCampaigns().map((campaign) => [
      campaign.name,
      campaign.id,
      campaign.channelLabel,
      campaign.segmentLabel,
      campaign.status,
      campaign.startedOn,
      campaign.spend.toFixed(2),
      campaign.revenue.toFixed(2),
      campaign.roas.toFixed(2),
      campaign.sessions,
      campaign.orders,
      `${(campaign.conversion * 100).toFixed(2)}%`,
      campaign.cpa.toFixed(2),
    ]);
    const escape = (value: string | number): string => {
      const text = String(value);
      return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
    };
    return [header, ...rows].map((row) => row.map(escape).join(',')).join('\n');
  }
}
