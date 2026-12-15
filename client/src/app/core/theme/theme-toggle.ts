import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { ThemeService } from './theme.service';

@Component({
  selector: 'app-theme-toggle',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button type="button" [attr.aria-label]="label()" [title]="label()" (click)="themes.toggle()">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        @if (themes.theme() === 'dark') {
          <circle cx="12" cy="12" r="4" />
          <path
            d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"
          />
        } @else {
          <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" />
        }
      </svg>
    </button>
  `,
  styles: `
    :host {
      position: absolute;
      top: var(--space-4);
      right: var(--space-4);
    }

    button {
      display: grid;
      place-items: center;
      width: 2.75rem;
      height: 2.75rem;
      border: 1px solid var(--color-input-border);
      border-radius: 50%;
      background: var(--color-card);
      color: var(--color-text);
      cursor: pointer;
    }

    svg {
      width: 1.25rem;
      height: 1.25rem;
      fill: none;
      stroke: currentColor;
      stroke-width: 2;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
  `,
})
export class ThemeToggle {
  protected readonly themes = inject(ThemeService);
  protected readonly label = computed(() =>
    this.themes.theme() === 'dark' ? 'Switch to light mode' : 'Switch to dark mode',
  );
}
