import {
  AfterViewInit,
  computed,
  Directive,
  ElementRef,
  inject,
  OnDestroy,
  signal,
} from '@angular/core';

/** Reports the content width of the host element so SVG charts can be laid out in real pixels. */
@Directive({ selector: '[appMeasure]', exportAs: 'measure' })
export class MeasureDirective implements AfterViewInit, OnDestroy {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly size = signal({ width: 0, height: 0 });
  private observer: ResizeObserver | null = null;

  readonly width = computed(() => this.size().width);
  readonly height = computed(() => this.size().height);

  ngAfterViewInit(): void {
    const element = this.host.nativeElement;
    this.observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) {
        return;
      }
      this.size.set({
        width: Math.round(entry.contentRect.width),
        height: Math.round(entry.contentRect.height),
      });
    });
    this.observer.observe(element);
    this.size.set({ width: element.clientWidth, height: element.clientHeight });
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }
}
