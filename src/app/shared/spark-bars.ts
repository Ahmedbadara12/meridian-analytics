import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-spark-bars',
  template: `
    <div class="bars" [attr.aria-label]="label()" role="img">
      @for (value of values(); track $index) {
        <span class="bars__bar" [style.height.%]="heightFor(value)" [style.background]="color()"></span>
      }
    </div>
  `,
  styles: `
    .bars {
      display: flex;
      align-items: flex-end;
      gap: 2px;
      height: 46px;
      width: 100%;
    }

    .bars__bar {
      flex: 1 1 0;
      min-height: 2px;
      border-radius: 2px;
      opacity: 0.85;
      transition: height 0.25s ease;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SparkBars {
  readonly values = input.required<number[]>();
  readonly color = input('#4f46e5');
  readonly label = input('Trend');

  private readonly peak = computed(() => Math.max(1, ...this.values()));

  protected heightFor(value: number): number {
    return Math.max(2, Math.round((value / this.peak()) * 100));
  }
}
