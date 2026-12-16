import type { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { PasswordField } from '../password-field';
import { emailAddress, maxNameLength, maxPasswordBytes, passwordsMatch } from '../validators';

const MESSAGES = {
  name: {
    required: 'Name is required.',
    pattern: 'Name is required.',
    maxlength: 'Name must be at most 100 characters.',
  },
  email: { required: 'Email is required.', email: 'Enter a valid email.' },
  password: {
    required: 'Password is required.',
    minlength: 'Password must be at least 8 characters.',
    maxBytes: 'Password is too long.',
  },
  confirm: { required: 'Confirm your password.', mismatch: 'Passwords do not match.' },
};

@Component({
  selector: 'app-sign-up',
  imports: [PasswordField, ReactiveFormsModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './sign-up.html',
})
export class SignUp {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly sending = signal(false);
  protected readonly serverError = signal<string | null>(null);

  protected readonly form = inject(NonNullableFormBuilder).group(
    {
      name: ['', [Validators.required, Validators.pattern(/\S/), maxNameLength]],
      email: ['', [Validators.required, emailAddress]],
      password: ['', [Validators.required, Validators.minLength(8), maxPasswordBytes]],
      confirm: ['', Validators.required],
    },
    { validators: passwordsMatch },
  );

  /** The message for a field the user has left or tried to submit, or null if it is fine. */
  protected errorFor(field: keyof typeof MESSAGES): string | null {
    const control = this.form.controls[field];
    if (!control.touched) return null;
    const errors = { ...control.errors, ...(field === 'confirm' ? this.form.errors : null) };
    const found = Object.entries(MESSAGES[field]).find(([key]) => key in errors);
    return found?.[1] ?? null;
  }

  protected submit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.sending()) return;

    this.sending.set(true);
    this.serverError.set(null);
    const { name, email, password } = this.form.getRawValue();
    this.auth
      .register({ name, email, password })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ message }) =>
          void this.router.navigateByUrl('/signin', { state: { notice: message } }),
        error: ({ error }: HttpErrorResponse) => {
          this.sending.set(false);
          this.serverError.set(error?.message ?? 'Could not reach the server. Please try again.');
        },
      });
  }
}
