import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import {
  CampaignColumn,
  ChannelId,
  CompareMode,
  MetricId,
  RangePresetId,
  SegmentId,
} from '../../core/models';
import { isoDate } from '../../core/data/dataset';
import {
  formatCompactCurrency,
  formatCurrency,
  formatDateLong,
  formatInt,
  formatMetric,
  formatPercent,
  formatRatio,
} from '../../core/format';
import { AnalyticsStore } from '../../core/services/analytics.store';
import { ThemeService } from '../../core/services/theme.service';
import { ToastService } from '../../core/services/toast.service';
import { DonutChart } from '../../shared/charts/donut-chart';
import { LineChart } from '../../shared/charts/line-chart';
import { KpiCard } from '../../shared/kpi-card';
import { MeasureDirective } from '../../shared/measure.directive';
import { SparkBars } from '../../shared/spark-bars';

interface Column {
  id: CampaignColumn;
  label: string;
  numeric: boolean;
}

@Component({
  selector: 'app-dashboard',
  imports: [KpiCard, LineChart, DonutChart, SparkBars, MeasureDirective],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Dashboard {
  protected readonly store = inject(AnalyticsStore);
  protected readonly theme = inject(ThemeService);
  private readonly toast = inject(ToastService);

  protected readonly breakdownView = signal<'bars' | 'donut'>('bars');
  protected readonly skeletonKpis = [0, 1, 2, 3, 4];
  protected readonly skeletonRows = [0, 1, 2, 3, 4, 5];

  protected readonly columns: Column[] = [
    { id: 'name', label: 'Campaign', numeric: false },
    { id: 'channel', label: 'Channel', numeric: false },
    { id: 'segment', label: 'Segment', numeric: false },
    { id: 'spend', label: 'Spend', numeric: true },
    { id: 'revenue', label: 'Revenue', numeric: true },
    { id: 'roas', label: 'ROAS', numeric: true },
    { id: 'orders', label: 'Orders', numeric: true },
    { id: 'conversion', label: 'CVR', numeric: true },
  ];

  protected readonly formatCurrency = formatCurrency;
  protected readonly formatCompactCurrency = formatCompactCurrency;
  protected readonly formatInt = formatInt;
  protected readonly formatPercent = formatPercent;
  protected readonly formatRatio = formatRatio;
  protected readonly formatDateLong = formatDateLong;
  protected readonly formatMetric = formatMetric;

  protected readonly chartColor = computed(() => (this.theme.isDark() ? '#8b8bfa' : '#4f46e5'));

  protected readonly startInput = computed(() => isoDate(this.store.range().start));
  protected readonly endInput = computed(() => isoDate(this.store.range().end));

  protected readonly hasSelection = computed(
    () => this.store.selectedChannels().length > 0 && this.store.selectedSegments().length > 0,
  );

  protected readonly donutSlices = computed(() =>
    this.store.breakdown().map((row) => ({
      id: row.id,
      label: row.label,
      value: row.value,
      color: row.color,
    })),
  );

  protected readonly peakBucket = computed(() => {
    const series = this.store.series();
    if (series.length === 0) {
      return null;
    }
    return series.reduce((best, point) => (point.value > best.value ? point : best), series[0]!);
  });

  protected readonly averageBucket = computed(() => {
    const series = this.store.series();
    if (series.length === 0) {
      return 0;
    }
    return series.reduce((total, point) => total + point.value, 0) / series.length;
  });

  protected readonly topChannel = computed(() => this.store.breakdown()[0] ?? null);

  protected readonly statusLabel: Record<string, string> = {
    active: 'Active',
    paused: 'Paused',
    learning: 'Learning',
  };

  protected readonly presetOptions = this.store.presets.filter((preset) => preset.id !== 'custom');

  // ------------------------------------------------------------------ filters

  protected onPreset(preset: RangePresetId): void {
    this.store.setPreset(preset);
  }

  protected onStart(event: Event): void {
    this.store.setCustomStart((event.target as HTMLInputElement).value);
  }

  protected onEnd(event: Event): void {
    this.store.setCustomEnd((event.target as HTMLInputElement).value);
  }

  protected onCompare(event: Event): void {
    this.store.setCompare((event.target as HTMLSelectElement).value as CompareMode);
  }

  protected onMetric(metric: MetricId): void {
    this.store.setMetric(metric);
  }

  protected isChannel(id: ChannelId): boolean {
    return this.store.selectedChannels().includes(id);
  }

  protected isSegment(id: SegmentId): boolean {
    return this.store.selectedSegments().includes(id);
  }

  protected onChannel(id: ChannelId): void {
    this.store.toggleChannel(id);
  }

  protected onSegment(id: SegmentId): void {
    this.store.toggleSegment(id);
  }

  protected onSearch(event: Event): void {
    this.store.setSearch((event.target as HTMLInputElement).value);
  }

  protected reset(): void {
    this.store.resetFilters();
  }

  protected compareHint(): string {
    return this.store.compare() === 'year' ? 'vs last year' : 'vs prev. period';
  }

  // ------------------------------------------------------------------ table

  protected sortBy(column: CampaignColumn): void {
    this.store.setSort(column);
  }

  protected ariaSort(column: CampaignColumn): 'ascending' | 'descending' | 'none' {
    const sort = this.store.sort();
    if (sort.column !== column) {
      return 'none';
    }
    return sort.direction === 'asc' ? 'ascending' : 'descending';
  }

  protected sortGlyph(column: CampaignColumn): string {
    const sort = this.store.sort();
    if (sort.column !== column) {
      return '↕';
    }
    return sort.direction === 'asc' ? '↑' : '↓';
  }

  protected toggleRow(id: string): void {
    this.store.toggleRow(id);
  }

  protected exportCsv(): void {
    const csv = this.store.toCsv();
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `meridian-campaigns-${isoDate(this.store.range().start)}-${isoDate(this.store.range().end)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    this.toast.show(`Exported ${this.store.campaignCount()} campaigns`);
  }
}
