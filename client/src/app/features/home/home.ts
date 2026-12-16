import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService, type User } from '../../core/auth/auth.service';
import { Tasks } from '../tasks/tasks';

@Component({
  selector: 'app-home',
  imports: [Tasks],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="card">
      @if (user(); as user) {
        <h1>Welcome, {{ user.name }}</h1>
        <p class="subtitle">You are signed in.</p>
      } @else if (failed()) {
        <p class="notice error" role="alert">Could not load your details. Reload to try again.</p>
      } @else {
        <p class="subtitle" role="status">Loading…</p>
      }
      <app-tasks />
      <button class="button" type="button" (click)="auth.logout()">Logout</button>
    </section>
  `,
})
export class Home {
  protected readonly auth = inject(AuthService);
  protected readonly user = signal<User | null>(null);
  protected readonly failed = signal(false);

  constructor() {
    this.auth
      .currentUser()
      .pipe(takeUntilDestroyed())
      .subscribe({
        next: (user) => this.user.set(user),
        error: () => this.failed.set(true),
      });
  }
}
