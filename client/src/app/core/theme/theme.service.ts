import { computed, effect, Injectable, signal } from '@angular/core';

export type Theme = 'light' | 'dark';

const THEME_KEY = 'theme'; // Also read by the script in index.html.

/** Follows the device's light/dark setting until the user picks a theme, which is then kept. */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly device = matchMedia('(prefers-color-scheme: dark)');
  private readonly deviceTheme = signal(toTheme(this.device.matches));
  private readonly savedTheme = signal(readSavedTheme());

  readonly theme = computed(() => this.savedTheme() ?? this.deviceTheme());

  constructor() {
    this.device.addEventListener('change', ({ matches }) => this.deviceTheme.set(toTheme(matches)));
    effect(() => {
      document.documentElement.dataset['theme'] = this.theme();
    });
  }

  toggle(): void {
    const theme = this.theme() === 'dark' ? 'light' : 'dark';
    localStorage.setItem(THEME_KEY, theme);
    this.savedTheme.set(theme);
  }
}

function toTheme(dark: boolean): Theme {
  return dark ? 'dark' : 'light';
}

function readSavedTheme(): Theme | null {
  const saved = localStorage.getItem(THEME_KEY);
  return saved === 'light' || saved === 'dark' ? saved : null;
}
