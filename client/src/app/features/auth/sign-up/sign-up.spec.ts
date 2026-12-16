import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { environment } from '../../../../environments/environment';
import { SignUp } from './sign-up';

const REGISTER = `${environment.apiUrl}/auth/register`;
const valid = {
  name: 'Ada',
  email: 'ada@example.com',
  password: 'your-password',
  confirm: 'your-password',
};
type Field = keyof typeof valid;

describe('SignUp', () => {
  let fixture: ComponentFixture<SignUp>;
  let page: HTMLElement;
  let http: HttpTestingController;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(SignUp);
    page = fixture.nativeElement;
    await fixture.whenStable();
  });

  afterEach(() => http.verify());

  const field = (id: Field) => page.querySelector<HTMLInputElement>(`#${id}`)!;
  const button = () => page.querySelector<HTMLButtonElement>('button[type=submit]')!;
  const serverError = () => page.querySelector('.server-error')?.textContent?.trim();
  const errorOf = (id: Field) =>
    page.querySelector(`#${field(id).getAttribute('aria-describedby')}`)?.textContent?.trim();

  async function fill(values: Partial<typeof valid>) {
    for (const [id, value] of Object.entries(values)) {
      field(id as Field).value = value;
      field(id as Field).dispatchEvent(new Event('input'));
    }
    await fixture.whenStable();
  }

  async function submit() {
    page.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
  }

  it('AC-19: shows an error on every empty field and sends nothing', async () => {
    expect(page.querySelector('form')).not.toBeNull();
    expect(page.querySelector('.error')).toBeNull();

    await submit();

    expect(errorOf('name')).toBe('Name is required.');
    expect(errorOf('email')).toBe('Email is required.');
    expect(errorOf('password')).toBe('Password is required.');
    expect(errorOf('confirm')).toBe('Confirm your password.');
    http.expectNone(REGISTER);
  });

  it('AC-19: shows an error when a field is left', async () => {
    field('email').dispatchEvent(new Event('blur'));
    await fixture.whenStable();

    expect(errorOf('email')).toBe('Email is required.');
    expect(field('name').getAttribute('aria-invalid')).toBe('false');
  });

  it.each<[Field, string, string]>([
    ['name', '   ', 'Name is required.'],
    ['name', 'a'.repeat(101), 'Name must be at most 100 characters.'],
    ['email', 'not-an-email', 'Enter a valid email.'],
    ['email', 'ada@example', 'Enter a valid email.'],
    ['password', 'x'.repeat(7), 'Password must be at least 8 characters.'],
    ['password', 'x'.repeat(73), 'Password is too long.'],
    ['password', 'é'.repeat(37), 'Password is too long.'],
    ['confirm', 'your-other-password', 'Passwords do not match.'],
  ])('AC-19: rejects %s %j', async (id, value, message) => {
    await fill({ ...valid, [id]: value });
    await submit();

    expect(errorOf(id)).toBe(message);
    expect(field(id).getAttribute('aria-invalid')).toBe('true');
    http.expectNone(REGISTER);
  });

  it('AC-19: ignores spaces around the name when checking its length, as the API does', async () => {
    await fill({ ...valid, name: ` ${'a'.repeat(100)} ` });
    await submit();

    expect(errorOf('name')).toBeUndefined();
    http.expectOne(REGISTER);
  });

  it('AC-19: notices when the password changes after it was confirmed', async () => {
    await fill(valid);
    field('confirm').dispatchEvent(new Event('blur'));
    await fill({ password: 'your-changed-password' });

    expect(errorOf('confirm')).toBe('Passwords do not match.');
  });

  it('AC-20: shows loading while sending, then goes to /signin with the message', async () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    await fill(valid);
    await submit();

    expect(button().disabled).toBe(true);
    expect(button().getAttribute('aria-busy')).toBe('true');
    const req = http.expectOne(REGISTER);
    const { name, email, password } = valid;
    expect(req.request.body).toEqual({ name, email, password });

    req.flush({ message: 'neutral' });
    expect(navigate).toHaveBeenCalledWith('/signin', { state: { notice: 'neutral' } });
  });

  it('AC-20: sends one request when submitted twice', async () => {
    await fill(valid);
    await submit();
    await submit();

    http.expectOne(REGISTER);
  });

  it.each([
    [{ message: 'Too many attempts.' }, 429, 'Too many attempts.'],
    [new ProgressEvent('error'), 0, 'Could not reach the server. Please try again.'],
  ])('AC-20: shows why it failed and can be sent again', async (body, status, message) => {
    await fill(valid);
    await submit();
    http.expectOne(REGISTER).flush(body, { status, statusText: 'Error' });
    await fixture.whenStable();

    expect(serverError()).toBe(message);
    expect(button().disabled).toBe(false);
    expect(button().getAttribute('aria-busy')).toBe('false');

    await submit();
    expect(serverError()).toBeUndefined();
    http.expectOne(REGISTER);
  });

  it('AC-21: links to /signin', () => {
    expect(page.querySelector('a')?.getAttribute('href')).toBe('/signin');
  });
});
