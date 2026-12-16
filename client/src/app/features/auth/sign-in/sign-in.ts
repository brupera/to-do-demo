import type { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { PasswordField } from '../password-field';
import { emailAddress } from '../validators';

const MESSAGES = {
  email: { required: 'Email is required.', email: 'Enter a valid email.' },
  password: { required: 'Password is required.' },
};

@Component({
  selector: 'app-sign-in',
  imports: [PasswordField, ReactiveFormsModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './sign-in.html',
})
export class SignIn {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  /** Passed on by the sign-up page. */
  protected readonly notice = this.router.currentNavigation()?.extras.state?.['notice'];
  protected readonly sending = signal(false);
  protected readonly serverError = signal<string | null>(null);

  protected readonly form = inject(NonNullableFormBuilder).group({
    email: ['', [Validators.required, emailAddress]],
    password: ['', Validators.required],
  });

  /** The message for a field the user has left or tried to submit, or null if it is fine. */
  protected errorFor(field: keyof typeof MESSAGES): string | null {
    const { touched, errors } = this.form.controls[field];
    if (!touched || !errors) return null;
    const found = Object.entries(MESSAGES[field]).find(([key]) => key in errors);
    return found?.[1] ?? null;
  }

  protected submit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.sending()) return;

    this.sending.set(true);
    this.serverError.set(null);
    this.auth
      .login(this.form.getRawValue())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => void this.router.navigateByUrl('/home'),
        error: ({ error }: HttpErrorResponse) => {
          this.sending.set(false);
          this.serverError.set(error?.message ?? 'Could not reach the server. Please try again.');
        },
      });
  }
}
