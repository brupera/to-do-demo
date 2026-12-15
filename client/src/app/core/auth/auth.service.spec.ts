import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';

const user = { id: '1', name: 'Ada', email: 'ada@example.com' };
const nowInSeconds = () => Math.floor(Date.now() / 1000);

/** A token whose claims can be read. The browser never checks the signature. */
const tokenWith = (claims: object) =>
  ['header', btoa(JSON.stringify(claims)).replace(/=+$/, ''), 'signature'].join('.');

describe('AuthService', () => {
  let auth: AuthService;
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    auth = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('FR-7: registers without storing anything', () => {
    const details = { name: 'Ada', email: user.email, password: 'your-password' };
    const received = vi.fn();
    auth.register(details).subscribe(received);

    const req = http.expectOne(`${environment.apiUrl}/auth/register`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(details);
    req.flush({ message: 'neutral' });

    expect(received).toHaveBeenCalledWith({ message: 'neutral' });
    expect(localStorage).toHaveLength(0);
  });

  it('FR-8: logs in, stores the token and returns the user', () => {
    const credentials = { email: user.email, password: 'your-password' };
    const received = vi.fn();
    auth.login(credentials).subscribe(received);

    const req = http.expectOne(`${environment.apiUrl}/auth/login`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(credentials);
    req.flush({ token: 'a-token', user });

    expect(received).toHaveBeenCalledWith(user);
    expect(localStorage.getItem('token')).toBe('a-token');
    expect(auth.token).toBe('a-token');
  });

  it('stores nothing when login fails', () => {
    const failed = vi.fn();
    auth.login({ email: user.email, password: 'your-password' }).subscribe({ error: failed });

    http
      .expectOne(`${environment.apiUrl}/auth/login`)
      .flush({ message: 'no' }, { status: 401, statusText: 'Unauthorized' });

    expect(failed).toHaveBeenCalledOnce();
    expect(auth.token).toBeNull();
  });

  it('FR-9: loads the current user', () => {
    const received = vi.fn();
    auth.currentUser().subscribe(received);

    http.expectOne(`${environment.apiUrl}/auth/me`).flush({ user });

    expect(received).toHaveBeenCalledWith(user);
  });

  it('FR-9: logs out by removing the token and going to /signin', () => {
    localStorage.setItem('token', 'a-token');
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);

    auth.logout();

    expect(localStorage.getItem('token')).toBeNull();
    expect(navigate).toHaveBeenCalledWith('/signin');
  });

  describe('AC-16: hasValidToken', () => {
    it('accepts a token that has not expired', () => {
      localStorage.setItem('token', tokenWith({ exp: nowInSeconds() + 60 }));
      expect(auth.hasValidToken()).toBe(true);
    });

    it('reads claims that need the URL-safe alphabet', () => {
      const claims = btoa(JSON.stringify({ exp: nowInSeconds() + 60, note: '???>>>' }));
      expect(claims).toMatch(/[+/]/);
      const urlSafe = claims.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
      localStorage.setItem('token', `header.${urlSafe}.signature`);

      expect(auth.hasValidToken()).toBe(true);
    });

    it.each([
      ['no token', null],
      ['an expired token', tokenWith({ exp: nowInSeconds() - 1 })],
      ['a token with no expiry', tokenWith({})],
      ['text that is not a token', 'nonsense'],
      ['unreadable claims', 'header.%%%.signature'],
      ['claims that are not an object', `header.${btoa('null')}.signature`],
    ])('rejects %s', (_case, token) => {
      if (token) localStorage.setItem('token', token);
      expect(auth.hasValidToken()).toBe(false);
    });
  });
});
