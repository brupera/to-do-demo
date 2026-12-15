import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl } from '@angular/forms';
import { beforeEach, describe, expect, it } from 'vitest';
import { PasswordField } from './password-field';

@Component({
  imports: [PasswordField],
  template: `
    <app-password-field
      fieldId="pw"
      label="Password"
      autocomplete="new-password"
      [control]="control"
      [error]="error()"
    />
  `,
})
class Host {
  readonly control = new FormControl('', { nonNullable: true });
  readonly error = signal<string | null>(null);
}

describe('AC-21: PasswordField', () => {
  let host: Host;
  let page: HTMLElement;
  let settle: () => Promise<unknown>;

  beforeEach(async () => {
    const fixture = TestBed.createComponent(Host);
    host = fixture.componentInstance;
    page = fixture.nativeElement;
    settle = () => fixture.whenStable();
    await settle();
  });

  const field = () => page.querySelector('input')!;
  const button = () => page.querySelector('button')!;

  it('hides the password until asked to show it, and keeps the value', async () => {
    field().value = 'your-password';
    field().dispatchEvent(new Event('input'));
    expect(host.control.value).toBe('your-password');
    expect(field().type).toBe('password');
    expect(button().getAttribute('aria-label')).toBe('Show password');

    button().click();
    await settle();
    expect(field().type).toBe('text');
    expect(field().value).toBe('your-password');
    expect(button().getAttribute('aria-label')).toBe('Hide password');

    button().click();
    await settle();
    expect(field().type).toBe('password');
  });

  it('does not submit the form it is in', () => {
    expect(button().type).toBe('button');
  });

  it('links its label and error to the input', async () => {
    expect(page.querySelector('label')!.htmlFor).toBe(field().id);
    expect(field().getAttribute('aria-invalid')).toBe('false');
    expect(field().hasAttribute('aria-describedby')).toBe(false);

    host.error.set('Password is required.');
    await settle();

    expect(field().getAttribute('aria-invalid')).toBe('true');
    const error = page.querySelector(`#${field().getAttribute('aria-describedby')}`);
    expect(error?.textContent).toContain('Password is required.');
  });
});
