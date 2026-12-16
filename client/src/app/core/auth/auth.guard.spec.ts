import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { authGuard } from './auth.guard';

@Component({ template: '' })
class Page {}

const tokenExpiringIn = (seconds: number) =>
  `header.${btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + seconds }))}.signature`;

describe('AC-16: authGuard', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'home', component: Page, canActivate: [authGuard] },
          { path: 'signin', component: Page },
        ]),
      ],
    });
  });

  const open = async (url: string) => {
    await RouterTestingHarness.create(url);
    return TestBed.inject(Router).url;
  };

  it('opens the page with an unexpired token', async () => {
    localStorage.setItem('token', tokenExpiringIn(60));
    expect(await open('/home')).toBe('/home');
  });

  it('goes to /signin without a token', async () => {
    expect(await open('/home')).toBe('/signin');
  });

  it('goes to /signin with an expired token', async () => {
    localStorage.setItem('token', tokenExpiringIn(-1));
    expect(await open('/home')).toBe('/signin');
  });
});
