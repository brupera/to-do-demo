import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ThemeService } from './theme.service';

/** Stands in for the device's light/dark setting, which jsdom does not have. */
function fakeDevice(dark: boolean) {
  const listeners: ((event: { matches: boolean }) => void)[] = [];
  const query = {
    matches: dark,
    addEventListener: (_type: string, listener: (event: { matches: boolean }) => void) =>
      listeners.push(listener),
  };
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => query),
  );
  return {
    change(nowDark: boolean) {
      query.matches = nowDark;
      listeners.forEach((listener) => listener({ matches: nowDark }));
    },
  };
}

const start = () => {
  const service = TestBed.inject(ThemeService);
  TestBed.tick();
  return service;
};
const pageTheme = () => document.documentElement.dataset['theme'];

describe('FR-13: ThemeService', () => {
  beforeEach(() => {
    localStorage.clear();
    delete document.documentElement.dataset['theme'];
  });

  afterEach(() => vi.unstubAllGlobals());

  it.each([
    [true, 'dark'],
    [false, 'light'],
  ])('follows the device when nothing is saved (dark: %s)', (dark, expected) => {
    fakeDevice(dark);

    expect(start().theme()).toBe(expected);
    expect(localStorage.getItem('theme')).toBeNull();
  });

  it('follows the device when it changes', () => {
    const device = fakeDevice(false);
    const service = start();

    device.change(true);

    expect(service.theme()).toBe('dark');
  });

  it('switches theme, applies it to the page and saves it', () => {
    fakeDevice(false);
    const service = start();

    service.toggle();
    TestBed.tick();

    expect(service.theme()).toBe('dark');
    expect(pageTheme()).toBe('dark');
    expect(localStorage.getItem('theme')).toBe('dark');
  });

  it('keeps the saved theme over the device setting', () => {
    localStorage.setItem('theme', 'dark');
    const device = fakeDevice(false);
    const service = start();

    expect(service.theme()).toBe('dark');
    device.change(false);
    expect(service.theme()).toBe('dark');
    expect(pageTheme()).toBe('dark');
  });

  it('ignores a saved value that is not a theme', () => {
    localStorage.setItem('theme', 'purple');
    fakeDevice(true);

    expect(start().theme()).toBe('dark');
  });
});
