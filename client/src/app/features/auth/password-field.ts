import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { type FormControl, ReactiveFormsModule } from '@angular/forms';

@Component({
  selector: 'app-password-field',
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="field">
      <label [for]="fieldId()">{{ label() }}</label>
      <div class="control">
        <input
          [id]="fieldId()"
          [type]="shown() ? 'text' : 'password'"
          [formControl]="control()"
          [attr.autocomplete]="autocomplete()"
          [attr.aria-invalid]="!!error()"
          [attr.aria-describedby]="error() ? fieldId() + '-error' : null"
        />
        <button type="button" [attr.aria-label]="toggleLabel()" (click)="shown.set(!shown())">
          {{ shown() ? 'Hide' : 'Show' }}
        </button>
      </div>
      @if (error(); as message) {
        <p class="error" role="alert" [id]="fieldId() + '-error'">{{ message }}</p>
      }
    </div>
  `,
  styles: `
    .control {
      position: relative;
    }

    input {
      padding-right: 4rem;
    }

    button {
      position: absolute;
      inset: 0 0 0 auto;
      min-width: 3.5rem;
      border: 0;
      border-radius: var(--radius-control);
      background: none;
      color: var(--color-link);
      font: inherit;
      font-size: 0.875rem;
      font-weight: 500;
      cursor: pointer;
    }
  `,
})
export class PasswordField {
  readonly control = input.required<FormControl<string>>();
  readonly fieldId = input.required<string>();
  readonly label = input.required<string>();
  readonly autocomplete = input.required<'current-password' | 'new-password'>();
  readonly error = input<string | null>(null);

  protected readonly shown = signal(false);
  protected readonly toggleLabel = computed(
    () => `${this.shown() ? 'Hide' : 'Show'} ${this.label().toLowerCase()}`,
  );
}
