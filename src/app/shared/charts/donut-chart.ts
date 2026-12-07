import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';

export interface DonutSlice {
  id: string;
  label: string;
  value: number;
  color: string;
}

@Component({
  selector: 'app-donut-chart',
  template: `
    <div class="donut" [style.width.px]="size()" [style.height.px]="size()">
      <svg [attr.width]="size()" [attr.height]="size()" [attr.viewBox]="'0 0 ' + size() + ' ' + size()" role="img" [attr.aria-label]="ariaLabel()">
        @if (single()) {
          <circle
            [attr.cx]="size() / 2"
            [attr.cy]="size() / 2"
            [attr.r]="midRadius()"
            fill="none"
            [attr.stroke]="slices()[0].color"
            [attr.stroke-width]="thickness()"
          />
        } @else {
          @for (slice of arcs(); track slice.id) {
            <path
              [attr.d]="slice.path"
              [attr.fill]="slice.color"
              [attr.opacity]="active() && active() !== slice.id ? 0.28 : 1"
              (pointerenter)="active.set(slice.id)"
              (pointerleave)="active.set(null)"
            />
          }
        }
      </svg>
      <div class="donut__center">
        <p class="donut__label">{{ centerLabel() }}</p>
        <p class="donut__value">{{ displayValue() }}</p>
        @if (activeSlice(); as slice) {
          <p class="donut__sub">{{ slice.label }}</p>
        } @else {
          <p class="donut__sub">{{ subLabel() }}</p>
        }
      </div>
    </div>
  `,
  styles: `
    .donut {
      position: relative;
      flex: none;
    }

    svg {
      display: block;
    }

    path {
      cursor: default;
      transition: opacity 0.15s ease;
    }

    .donut__center {
      position: absolute;
      inset: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      pointer-events: none;
      padding: 0 22%;
    }

    .donut__label {
      font-size: 10.5px;
      font-weight: 700;
      letter-spacing: 0.1em;
      text-transform: uppercase;
      color: var(--muted-soft);
      margin-bottom: 3px;
    }

    .donut__value {
      font-family: var(--font-display);
      font-size: 19px;
      font-weight: 700;
      letter-spacing: -0.02em;
      color: var(--ink);
      line-height: 1.1;
    }

    .donut__sub {
      margin-top: 3px;
      font-size: 11px;
      color: var(--muted);
      line-height: 1.25;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DonutChart {
  readonly slices = input.required<DonutSlice[]>();
  readonly size = input(196);
  readonly thickness = input(24);
  readonly centerLabel = input('Total');
  readonly centerValue = input('');
  readonly subLabel = input('');

  protected readonly active = signal<string | null>(null);

  protected readonly midRadius = computed(() => this.size() / 2 - this.thickness() / 2);

  private readonly total = computed(() =>
    this.slices().reduce((sum, slice) => sum + slice.value, 0),
  );

  protected readonly single = computed(() => {
    const visible = this.slices().filter((slice) => slice.value > 0);
    return visible.length <= 1;
  });

  protected readonly arcs = computed(() => {
    const slices = this.slices().filter((slice) => slice.value > 0);
    const total = this.total() || 1;
    const outer = this.size() / 2;
    const inner = outer - this.thickness();
    const gap = slices.length > 1 ? 0.022 : 0;
    let angle = -Math.PI / 2;
    return slices.map((slice) => {
      const sweep = (slice.value / total) * Math.PI * 2;
      const start = angle + gap / 2;
      const end = angle + sweep - gap / 2;
      angle += sweep;
      return { ...slice, path: this.arcPath(outer, inner, start, Math.max(start + 0.001, end)) };
    });
  });

  protected readonly activeSlice = computed(() => {
    const id = this.active();
    if (!id) {
      return null;
    }
    return this.slices().find((slice) => slice.id === id) ?? null;
  });

  protected readonly displayValue = computed(() => {
    const slice = this.activeSlice();
    if (slice) {
      const total = this.total() || 1;
      return `${Math.round((slice.value / total) * 100)}%`;
    }
    return this.centerValue();
  });

  protected readonly ariaLabel = computed(() => {
    const parts = this.slices().map((slice) => `${slice.label} ${Math.round((slice.value / (this.total() || 1)) * 100)} percent`);
    return `Breakdown by channel: ${parts.join(', ')}`;
  });

  private arcPath(outer: number, inner: number, start: number, end: number): string {
    const cx = this.size() / 2;
    const cy = this.size() / 2;
    const large = end - start > Math.PI ? 1 : 0;
    const x1 = cx + outer * Math.cos(start);
    const y1 = cy + outer * Math.sin(start);
    const x2 = cx + outer * Math.cos(end);
    const y2 = cy + outer * Math.sin(end);
    const x3 = cx + inner * Math.cos(end);
    const y3 = cy + inner * Math.sin(end);
    const x4 = cx + inner * Math.cos(start);
    const y4 = cy + inner * Math.sin(start);
    return [
      `M ${x1.toFixed(2)} ${y1.toFixed(2)}`,
      `A ${outer} ${outer} 0 ${large} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`,
      `L ${x3.toFixed(2)} ${y3.toFixed(2)}`,
      `A ${inner} ${inner} 0 ${large} 0 ${x4.toFixed(2)} ${y4.toFixed(2)}`,
      'Z',
    ].join(' ');
  }
}
