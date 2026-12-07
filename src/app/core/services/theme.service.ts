import { computed, effect, Injectable, signal } from '@angular/core';

export type Theme = 'light' | 'dark';

const STORAGE_KEY = 'meridian.theme';

function initialTheme(): Theme {
  if (typeof document !== 'undefined') {
    const fromDocument = document.documentElement.dataset['theme'];
    if (fromDocument === 'light' || fromDocument === 'dark') {
      return fromDocument;
    }
  }
  if (typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
}

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly state = signal<Theme>(initialTheme());

  readonly theme = this.state.asReadonly();
  readonly isDark = computed(() => this.state() === 'dark');

  constructor() {
    effect(() => {
      const theme = this.state();
      document.documentElement.dataset['theme'] = theme;
      try {
        localStorage.setItem(STORAGE_KEY, theme);
      } catch {
        // Storage can be unavailable in private modes; the theme still applies for this session.
      }
    });
  }

  toggle(): void {
    this.state.update((theme) => (theme === 'dark' ? 'light' : 'dark'));
  }
}
