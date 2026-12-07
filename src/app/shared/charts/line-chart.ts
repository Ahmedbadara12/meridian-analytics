import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { Granularity, MetricId, SeriesPoint } from '../../core/models';
import { formatMetric } from '../../core/format';

const PAD = { top: 20, right: 14, bottom: 28, left: 62 };
let chartSeq = 0;

@Component({
  selector: 'app-line-chart',
  template: `
    <div class="lc" [style.height.px]="height()">
      @if (width() > 0 && points().length > 0) {
        <svg
          [attr.width]="width()"
          [attr.height]="height()"
          [attr.viewBox]="'0 0 ' + width() + ' ' + height()"
          role="img"
          [attr.aria-label]="ariaLabel()"
          (pointermove)="onMove($event)"
          (pointerleave)="hover.set(null)"
        >
          <defs>
            <linearGradient [attr.id]="gradientId" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" [attr.stop-color]="color()" stop-opacity="0.26" />
              <stop offset="70%" [attr.stop-color]="color()" stop-opacity="0.06" />
              <stop offset="100%" [attr.stop-color]="color()" stop-opacity="0" />
            </linearGradient>
          </defs>

          @for (tick of yTicks(); track tick.label) {
            <line
              [attr.x1]="pad.left"
              [attr.x2]="width() - pad.right"
              [attr.y1]="tick.y"
              [attr.y2]="tick.y"
              class="lc__grid"
              [class.lc__grid--base]="tick.value === 0"
            />
            <text [attr.x]="pad.left - 12" [attr.y]="tick.y + 4" class="lc__axis" text-anchor="end">
              {{ tick.label }}
            </text>
          }

          <path [attr.d]="areaPath()" [attr.fill]="'url(#' + gradientId + ')'" />

          @if (showPrevious() && previousPath()) {
            <path [attr.d]="previousPath()" class="lc__prev" />
          }

          <path
            [attr.d]="linePath()"
            fill="none"
            [attr.stroke]="color()"
            stroke-width="2.4"
            stroke-linecap="round"
            stroke-linejoin="round"
          />

          @if (points().length <= 14) {
            @for (coord of coords(); track $index) {
              <circle [attr.cx]="coord.x" [attr.cy]="coord.y" r="3" [attr.fill]="color()" />
            }
          }

          @for (label of xLabels(); track label.index) {
            <text [attr.x]="label.x" [attr.y]="height() - 8" class="lc__axis" text-anchor="middle">
              {{ label.label }}
            </text>
          }

          @if (hovered(); as point) {
            <line
              [attr.x1]="point.x"
              [attr.x2]="point.x"
              [attr.y1]="pad.top"
              [attr.y2]="height() - pad.bottom"
              class="lc__cross"
            />
            <circle [attr.cx]="point.x" [attr.cy]="point.y" r="5.5" [attr.fill]="color()" class="lc__dot" />
          }
        </svg>

        @if (hovered(); as point) {
          <div
            class="lc__tip"
            [style.left.px]="tooltipLeft(point.x)"
            [style.top.px]="tooltipTop(point.y)"
          >
            <p class="lc__tip-label">{{ point.fullLabel }}</p>
            <p class="lc__tip-value">
              <span class="lc__swatch" [style.background]="color()"></span>
              {{ formatValue(point.value) }}
            </p>
            @if (showPrevious()) {
              <p class="lc__tip-prev">
                <span class="lc__swatch lc__swatch--prev"></span>
                {{ formatValue(point.previous) }}
                <span class="lc__tip-delta" [class.is-up]="point.value >= point.previous">
                  {{ deltaText(point.value, point.previous) }}
                </span>
              </p>
            }
          </div>
        }
      }
    </div>
  `,
  styles: `
    .lc {
      position: relative;
      width: 100%;
    }

    svg {
      display: block;
      overflow: visible;
      touch-action: pan-y;
    }

    .lc__grid {
      stroke: var(--grid);
      stroke-width: 1;
      stroke-dasharray: 3 5;
    }

    .lc__grid--base {
      stroke-dasharray: none;
      stroke: var(--line);
    }

    .lc__axis {
      fill: var(--muted-soft);
      font-size: 11px;
      font-family: var(--font-sans);
      font-variant-numeric: tabular-nums;
    }

    .lc__prev {
      fill: none;
      stroke: var(--muted-soft);
      stroke-width: 1.6;
      stroke-dasharray: 5 5;
      opacity: 0.8;
    }

    .lc__cross {
      stroke: var(--muted-soft);
      stroke-width: 1;
      stroke-dasharray: 3 4;
    }

    .lc__dot {
      stroke: var(--surface);
      stroke-width: 2.5;
    }

    .lc__tip {
      position: absolute;
      transform: translate(-50%, -100%);
      min-width: 148px;
      padding: 9px 11px;
      border-radius: 10px;
      background: var(--surface);
      border: 1px solid var(--line);
      box-shadow: var(--shadow-md);
      pointer-events: none;
      z-index: 4;
      font-size: 12px;
    }

    .lc__tip-label {
      color: var(--muted);
      font-size: 11px;
      font-weight: 600;
      letter-spacing: 0.02em;
      margin-bottom: 4px;
    }

    .lc__tip-value {
      display: flex;
      align-items: center;
      gap: 6px;
      font-weight: 700;
      font-size: 14px;
      color: var(--ink);
      font-variant-numeric: tabular-nums;
    }

    .lc__tip-prev {
      display: flex;
      align-items: center;
      gap: 6px;
      margin-top: 3px;
      color: var(--muted);
      font-variant-numeric: tabular-nums;
    }

    .lc__swatch {
      width: 8px;
      height: 8px;
      border-radius: 3px;
      flex: none;
    }

    .lc__swatch--prev {
      background: var(--muted-soft);
      opacity: 0.7;
    }

    .lc__tip-delta {
      margin-left: auto;
      font-weight: 600;
      color: var(--neg);
    }

    .lc__tip-delta.is-up {
      color: var(--pos);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LineChart {
  readonly points = input.required<SeriesPoint[]>();
  readonly width = input.required<number>();
  readonly height = input(300);
  readonly color = input('#4f46e5');
  readonly metric = input.required<MetricId>();
  readonly showPrevious = input(true);
  readonly granularity = input<Granularity>('day');
  readonly previousLabel = input('Previous period');

  protected readonly pad = PAD;
  protected readonly hover = signal<number | null>(null);
  protected readonly gradientId = `lc-grad-${(chartSeq += 1)}`;

  private readonly innerWidth = computed(() => Math.max(1, this.width() - PAD.left - PAD.right));
  private readonly innerHeight = computed(() => Math.max(1, this.height() - PAD.top - PAD.bottom));

  private readonly maxValue = computed(() => {
    const values = this.points().flatMap((point) => [
      point.value,
      this.showPrevious() ? point.previous : 0,
    ]);
    return Math.max(1, ...values) * 1.08;
  });

  private readonly stepX = computed(() => {
    const count = this.points().length;
    return count > 1 ? this.innerWidth() / (count - 1) : 0;
  });

  protected xFor(index: number): number {
    if (this.points().length <= 1) {
      return PAD.left + this.innerWidth() / 2;
    }
    return PAD.left + index * this.stepX();
  }

  protected yFor(value: number): number {
    return PAD.top + this.innerHeight() - (value / this.maxValue()) * this.innerHeight();
  }

  protected readonly coords = computed(() =>
    this.points().map((point, index) => ({ x: this.xFor(index), y: this.yFor(point.value) })),
  );

  protected readonly yTicks = computed(() =>
    [0, 0.25, 0.5, 0.75, 1].map((fraction) => {
      const value = this.maxValue() * fraction;
      return {
        value,
        y: this.yFor(value),
        label: formatMetric(value, this.metric(), true),
      };
    }),
  );

  protected readonly xLabels = computed(() => {
    const points = this.points();
    const count = points.length;
    if (count === 0) {
      return [] as { index: number; x: number; label: string }[];
    }
    const target = Math.max(2, Math.min(7, Math.floor(this.width() / 118)));
    const stride = Math.max(1, Math.ceil(count / target));
    const labels: { index: number; x: number; label: string }[] = [];
    for (let index = 0; index < count; index += stride) {
      const point = points[index];
      if (point) {
        labels.push({ index, x: this.xFor(index), label: point.label });
      }
    }
    const last = points[count - 1];
    const lastLabel = labels[labels.length - 1];
    if (last && lastLabel && lastLabel.index !== count - 1) {
      labels.push({ index: count - 1, x: this.xFor(count - 1), label: last.label });
    }
    return labels;
  });

  private smoothPath(series: { x: number; y: number }[]): string {
    if (series.length === 0) {
      return '';
    }
    const first = series[0];
    if (!first) {
      return '';
    }
    if (series.length < 3) {
      return series
        .map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x.toFixed(1)} ${point.y.toFixed(1)}`)
        .join(' ');
    }
    let path = `M ${first.x.toFixed(1)} ${first.y.toFixed(1)}`;
    for (let index = 0; index < series.length - 1; index++) {
      const p0 = series[index - 1] ?? series[index]!;
      const p1 = series[index]!;
      const p2 = series[index + 1]!;
      const p3 = series[index + 2] ?? p2;
      const c1x = p1.x + (p2.x - p0.x) / 6;
      const c1y = p1.y + (p2.y - p0.y) / 6;
      const c2x = p2.x - (p3.x - p1.x) / 6;
      const c2y = p2.y - (p3.y - p1.y) / 6;
      path += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
    }
    return path;
  }

  protected readonly linePath = computed(() => this.smoothPath(this.coords()));

  protected readonly previousPath = computed(() => {
    if (!this.showPrevious()) {
      return '';
    }
    return this.smoothPath(
      this.points().map((point, index) => ({ x: this.xFor(index), y: this.yFor(point.previous) })),
    );
  });

  protected readonly areaPath = computed(() => {
    const coords = this.coords();
    const first = coords[0];
    const last = coords[coords.length - 1];
    if (!first || !last) {
      return '';
    }
    const baseline = PAD.top + this.innerHeight();
    return `${this.linePath()} L ${last.x.toFixed(1)} ${baseline.toFixed(1)} L ${first.x.toFixed(1)} ${baseline.toFixed(1)} Z`;
  });

  protected readonly hovered = computed(() => {
    const index = this.hover();
    if (index === null) {
      return null;
    }
    const point = this.points()[index];
    const coord = this.coords()[index];
    if (!point || !coord) {
      return null;
    }
    return { ...point, x: coord.x, y: coord.y };
  });

  protected readonly ariaLabel = computed(() => {
    const points = this.points();
    if (points.length === 0) {
      return 'No data';
    }
    const first = points[0];
    const last = points[points.length - 1];
    return `${this.metric()} by ${this.granularity()}, from ${first?.label ?? ''} to ${last?.label ?? ''}. Latest ${formatMetric(last?.value ?? 0, this.metric())}.`;
  });

  protected onMove(event: PointerEvent): void {
    const target = event.currentTarget as SVGSVGElement | null;
    if (!target) {
      return;
    }
    const rect = target.getBoundingClientRect();
    if (rect.width === 0) {
      return;
    }
    const scale = this.width() / rect.width;
    const x = (event.clientX - rect.left) * scale;
    const count = this.points().length;
    if (count === 0) {
      return;
    }
    const step = this.stepX();
    const raw = step > 0 ? (x - PAD.left) / step : 0;
    this.hover.set(Math.max(0, Math.min(count - 1, Math.round(raw))));
  }

  protected tooltipLeft(x: number): number {
    return Math.min(Math.max(x, 92), Math.max(92, this.width() - 92));
  }

  protected tooltipTop(y: number): number {
    return Math.max(6, y - 14);
  }

  protected formatValue(value: number): string {
    return formatMetric(value, this.metric());
  }

  protected deltaText(value: number, previous: number): string {
    if (previous === 0) {
      return value === 0 ? '0%' : 'new';
    }
    const delta = ((value - previous) / previous) * 100;
    const sign = delta >= 0 ? '+' : '−';
    return `${sign}${Math.abs(delta).toFixed(1)}%`;
  }
}
