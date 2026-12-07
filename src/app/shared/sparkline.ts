import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-sparkline',
  template: `
    <svg
      [attr.viewBox]="'0 0 ' + width() + ' ' + height()"
      [attr.width]="width()"
      [attr.height]="height()"
      aria-hidden="true"
      preserveAspectRatio="none"
    >
      @if (areaPath()) {
        <path [attr.d]="areaPath()" [attr.fill]="color()" opacity="0.13" />
      }
      <path
        [attr.d]="linePath()"
        fill="none"
        [attr.stroke]="color()"
        stroke-width="1.6"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    </svg>
  `,
  styles: `
    :host {
      display: block;
    }

    svg {
      display: block;
      overflow: visible;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Sparkline {
  readonly values = input.required<number[]>();
  readonly color = input('#4f46e5');
  readonly width = input(88);
  readonly height = input(30);

  private readonly points = computed(() => {
    const values = this.values();
    if (values.length === 0) {
      return [];
    }
    const max = Math.max(...values);
    const min = Math.min(...values, 0);
    const span = max - min || 1;
    const step = values.length > 1 ? this.width() / (values.length - 1) : 0;
    return values.map((value, index) => ({
      x: index * step,
      y: this.height() - ((value - min) / span) * (this.height() - 3) - 1.5,
    }));
  });

  protected readonly linePath = computed(() => {
    const points = this.points();
    if (points.length === 0) {
      return '';
    }
    return points
      .map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x.toFixed(1)} ${point.y.toFixed(1)}`)
      .join(' ');
  });

  protected readonly areaPath = computed(() => {
    const points = this.points();
    if (points.length < 2) {
      return '';
    }
    const first = points[0];
    const last = points[points.length - 1];
    if (!first || !last) {
      return '';
    }
    return `${this.linePath()} L ${last.x.toFixed(1)} ${this.height()} L ${first.x.toFixed(1)} ${this.height()} Z`;
  });
}
