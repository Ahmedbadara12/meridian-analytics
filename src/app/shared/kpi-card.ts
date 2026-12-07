import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Kpi } from '../core/models';
import { formatDelta, formatMetric, formatPercent } from '../core/format';
import { Sparkline } from './sparkline';

const METRIC_COLORS: Record<string, string> = {
  revenue: '#4f46e5',
  orders: '#0ea5e9',
  sessions: '#8b5cf6',
  conversion: '#10b981',
  aov: '#f97316',
};

@Component({
  selector: 'app-kpi-card',
  imports: [Sparkline],
  template: `
    <article class="kpi">
      <header class="kpi__head">
        <p class="kpi__label">{{ kpi().label }}</p>
        <span class="kpi__delta" [class.kpi__delta--up]="kpi().delta >= 0" [class.kpi__delta--down]="kpi().delta < 0">
          <svg width="9" height="9" viewBox="0 0 12 12" aria-hidden="true" [class.kpi__arrow--down]="kpi().delta < 0">
            <path d="M6 1.5 11 9H1z" fill="currentColor" />
          </svg>
          {{ deltaText() }}
        </span>
      </header>

      <p class="kpi__value">{{ valueText() }}</p>

      <footer class="kpi__foot">
        <app-sparkline [values]="kpi().spark" [color]="color()" [width]="104" [height]="30" />
        <p class="kpi__hint">
          {{ previousText() }} <span>{{ compareLabel() }}</span>
        </p>
      </footer>
    </article>
  `,
  styles: `
    .kpi {
      display: flex;
      flex-direction: column;
      gap: 10px;
      padding: 16px 18px 14px;
      background: var(--surface);
      border: 1px solid var(--line);
      border-radius: var(--radius);
      box-shadow: var(--shadow-sm);
      transition: border-color 0.15s ease, transform 0.15s ease;
      min-width: 0;
    }

    .kpi:hover {
      border-color: color-mix(in srgb, var(--accent) 30%, var(--line));
    }

    .kpi__head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }

    .kpi__label {
      font-size: 12.5px;
      font-weight: 600;
      color: var(--muted);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .kpi__delta {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      height: 22px;
      padding: 0 7px;
      border-radius: var(--radius-pill);
      font-size: 11.5px;
      font-weight: 700;
      font-variant-numeric: tabular-nums;
      background: var(--pos-soft);
      color: var(--pos);
      flex: none;
    }

    .kpi__delta--down {
      background: var(--neg-soft);
      color: var(--neg);
    }

    .kpi__arrow--down {
      transform: rotate(180deg);
    }

    .kpi__value {
      font-family: var(--font-display);
      font-size: 27px;
      font-weight: 700;
      letter-spacing: -0.03em;
      line-height: 1.05;
      color: var(--ink);
      font-variant-numeric: tabular-nums;
    }

    .kpi__foot {
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      gap: 10px;
    }

    .kpi__hint {
      font-size: 11px;
      color: var(--muted-soft);
      text-align: right;
      line-height: 1.35;
      font-variant-numeric: tabular-nums;
    }

    .kpi__hint span {
      display: block;
      color: var(--muted-soft);
      opacity: 0.85;
    }

    @media (max-width: 560px) {
      .kpi__value {
        font-size: 23px;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class KpiCard {
  readonly kpi = input.required<Kpi>();
  readonly compareLabel = input('vs previous period');

  protected readonly color = computed(() => METRIC_COLORS[this.kpi().id] ?? '#4f46e5');

  protected readonly valueText = computed(() => formatMetric(this.kpi().value, this.kpi().id, true));

  protected readonly previousText = computed(() => {
    const kpi = this.kpi();
    if (kpi.id === 'conversion') {
      return formatPercent(kpi.previous, 2);
    }
    return formatMetric(kpi.previous, kpi.id, true);
  });

  protected readonly deltaText = computed(() => formatDelta(this.kpi().delta));
}
