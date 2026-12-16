import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { environment } from '../../../../environments/environment';
import { SignIn } from './sign-in';

const LOGIN = `${environment.apiUrl}/auth/login`;
const valid = { email: 'ada@example.com', password: 'your-password' };
type Field = keyof typeof valid;

describe('SignIn', () => {
  let fixture: ComponentFixture<SignIn>;
  let page: HTMLElement;
  let http: HttpTestingController;

  beforeEach(async () => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'signin', component: SignIn }]),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(SignIn);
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

  it('AC-19: shows errors on empty fields and sends nothing', async () => {
    await submit();

    expect(errorOf('email')).toBe('Email is required.');
    expect(errorOf('password')).toBe('Password is required.');
    http.expectNone(LOGIN);
  });

  it('AC-19: rejects an invalid email when the field is left', async () => {
    await fill({ email: 'not-an-email' });
    field('email').dispatchEvent(new Event('blur'));
    await fixture.whenStable();

    expect(errorOf('email')).toBe('Enter a valid email.');
  });

  it('sends a short password, because only sign up has a length rule', async () => {
    await fill({ ...valid, password: 'x' });
    await submit();

    http.expectOne(LOGIN);
  });

  it('AC-20: shows loading while sending, then goes to /home', async () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    await fill(valid);
    await submit();

    expect(button().disabled).toBe(true);
    expect(button().getAttribute('aria-busy')).toBe('true');
    const req = http.expectOne(LOGIN);
    expect(req.request.body).toEqual(valid);

    req.flush({ token: 'a-token', user: { id: '1', name: 'Ada', email: valid.email } });
    expect(navigate).toHaveBeenCalledWith('/home');
  });

  it('AC-20: sends one request when submitted twice', async () => {
    await fill(valid);
    await submit();
    await submit();

    http.expectOne(LOGIN);
  });

  it.each([
    [{ message: 'Email or password is incorrect.' }, 401, 'Email or password is incorrect.'],
    [new ProgressEvent('error'), 0, 'Could not reach the server. Please try again.'],
  ])('AC-20: shows why it failed and can be sent again', async (body, status, message) => {
    await fill(valid);
    await submit();
    http.expectOne(LOGIN).flush(body, { status, statusText: 'Error' });
    await fixture.whenStable();

    expect(serverError()).toBe(message);
    expect(button().disabled).toBe(false);

    await submit();
    expect(serverError()).toBeUndefined();
    http.expectOne(LOGIN);
  });

  it('AC-21: links to /signup', () => {
    expect(page.querySelector('a')?.getAttribute('href')).toBe('/signup');
  });

  it('FR-7: shows the message passed on by sign up, and none otherwise', async () => {
    expect(page.querySelector('.notice')).toBeNull();

    const harness = await RouterTestingHarness.create();
    await TestBed.inject(Router).navigateByUrl('/signin', { state: { notice: 'neutral' } });
    await harness.fixture.whenStable();

    const notice = harness.routeNativeElement?.querySelector('.notice');
    expect(notice?.textContent?.trim()).toBe('neutral');
  });
});
