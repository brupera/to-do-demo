import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, type Mock, vi } from 'vitest';
import { environment } from '../../../environments/environment';
import { authInterceptor } from './auth.interceptor';

const { apiUrl } = environment;
const UNAUTHORISED = { status: 401, statusText: 'Unauthorized' };

describe('authInterceptor', () => {
  let client: HttpClient;
  let http: HttpTestingController;
  let navigate: Mock;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    client = TestBed.inject(HttpClient);
    http = TestBed.inject(HttpTestingController);
    navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true) as Mock;
  });

  afterEach(() => http.verify());

  const send = (url: string) => {
    const failed = vi.fn();
    client.get(url).subscribe({ error: failed });
    return { req: http.expectOne(url), failed };
  };

  it('FR-11: adds the Bearer token to requests to this API', () => {
    localStorage.setItem('token', 'a-token');

    const { req } = send(`${apiUrl}/auth/me`);

    expect(req.request.headers.get('Authorization')).toBe('Bearer a-token');
    req.flush({});
  });

  it('sends no Authorization header without a token', () => {
    const { req } = send(`${apiUrl}/auth/me`);

    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({});
  });

  it.each([
    'https://other.example/api/auth/me',
    `https://other.example/?next=${apiUrl}/`,
    `${apiUrl}.other.example/auth/me`,
    '/assets/data.json',
  ])('AC-18: does not send the token to %s', (url) => {
    localStorage.setItem('token', 'a-token');
    const own = send(`${apiUrl}/auth/me`);
    expect(own.req.request.headers.has('Authorization')).toBe(true);
    own.req.flush({});

    const { req } = send(url);

    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({});
  });

  it('AC-17: removes a rejected token and goes to /signin', () => {
    localStorage.setItem('token', 'a-token');
    const { req, failed } = send(`${apiUrl}/auth/me`);

    req.flush({ message: 'Please sign in.' }, UNAUTHORISED);

    expect(localStorage.getItem('token')).toBeNull();
    expect(navigate).toHaveBeenCalledWith('/signin');
    expect(failed).toHaveBeenCalledOnce();
  });

  it.each([403, 500])('keeps the token after a %i response', (status) => {
    localStorage.setItem('token', 'a-token');
    const { req, failed } = send(`${apiUrl}/auth/me`);

    req.flush({ message: 'no' }, { status, statusText: 'Error' });

    expect(failed).toHaveBeenCalledOnce();
    expect(localStorage.getItem('token')).toBe('a-token');
    expect(navigate).not.toHaveBeenCalled();
  });

  it('leaves a 401 from the login form to the form', () => {
    localStorage.setItem('token', 'old-token');
    const { req, failed } = send(`${apiUrl}/auth/login`);

    req.flush({ message: 'Email or password is incorrect.' }, UNAUTHORISED);

    expect(failed).toHaveBeenCalledOnce();
    expect(navigate).not.toHaveBeenCalled();
  });

  it('keeps a newer token when an older one is rejected late', () => {
    localStorage.setItem('token', 'old-token');
    const { req } = send(`${apiUrl}/auth/me`);
    localStorage.setItem('token', 'new-token');

    req.flush({ message: 'Please sign in.' }, UNAUTHORISED);

    expect(localStorage.getItem('token')).toBe('new-token');
    expect(navigate).not.toHaveBeenCalled();
  });
});
