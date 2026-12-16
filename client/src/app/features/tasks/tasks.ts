import type { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  type ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { type Task, TasksService } from './tasks.service';

const MAX_TITLE_LENGTH = 200; // The API's limit. See the spec for TODO-2.

@Component({
  selector: 'app-tasks',
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './tasks.html',
  styles: `
    :host {
      display: block;
      margin-bottom: var(--space-6);
    }

    h2 {
      margin: var(--space-6) 0 var(--space-2);
      font-size: 1.125rem;
      font-weight: 600;
    }

    .hint {
      margin: var(--space-2) 0 0;
    }

    ul {
      margin: 0;
      padding: 0;
      list-style: none;
    }

    li {
      padding: var(--space-2) 0;
      border-top: 1px solid var(--color-input-border);
      overflow-wrap: anywhere;
      white-space: pre-wrap;
    }
  `,
})
export class Tasks {
  private readonly api = inject(TasksService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly field = viewChild<ElementRef<HTMLInputElement>>('field');

  /** Null until the tasks have loaded. */
  protected readonly tasks = signal<Task[] | null>(null);
  protected readonly loadFailed = signal(false);
  protected readonly sending = signal(false);
  protected readonly added = signal(false);
  protected readonly titleError = signal<string | null>(null);
  protected readonly serverError = signal<string | null>(null);

  protected readonly form = inject(NonNullableFormBuilder).group({ title: '' });

  constructor() {
    this.api
      .list()
      .pipe(takeUntilDestroyed())
      .subscribe({
        next: (tasks) => this.tasks.set(tasks),
        error: () => this.loadFailed.set(true),
      });
  }

  protected submit(): void {
    if (this.sending()) return;

    const title = this.form.getRawValue().title.trim();
    this.added.set(false);
    this.serverError.set(null);
    // Checked only here: leaving the empty field after adding a task is not a mistake.
    this.titleError.set(findTitleError(title));
    if (this.titleError()) return;

    this.sending.set(true);
    this.api
      .add(title)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (task) => {
          this.tasks.update((tasks) => [task, ...(tasks ?? [])]);
          this.sending.set(false);
          this.added.set(true);
          this.form.reset();
          this.field()?.nativeElement.focus();
        },
        error: ({ error }: HttpErrorResponse) => {
          this.sending.set(false);
          this.serverError.set(error?.message ?? 'Could not reach the server. Please try again.');
        },
      });
  }
}

function findTitleError(title: string): string | null {
  if (!title) return 'Title is required.';
  if (title.length > MAX_TITLE_LENGTH) {
    return `Title must be at most ${MAX_TITLE_LENGTH} characters.`;
  }
  return null;
}
