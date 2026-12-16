import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { environment } from '../../../environments/environment';
import { Tasks } from './tasks';

const TASKS = `${environment.apiUrl}/tasks`;
const milk = { id: '1', title: 'Buy milk' };
const bread = { id: '2', title: 'Buy bread' };

describe('Tasks', () => {
  let fixture: ComponentFixture<Tasks>;
  let page: HTMLElement;
  let http: HttpTestingController;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(Tasks);
    page = fixture.nativeElement;
    document.body.append(page);
    await fixture.whenStable();
  });

  afterEach(() => {
    page.remove();
    http.verify();
  });

  const field = () => page.querySelector<HTMLInputElement>('#title')!;
  const button = () => page.querySelector<HTMLButtonElement>('button[type=submit]')!;
  const titles = () => [...page.querySelectorAll('li')].map((item) => item.textContent);
  const status = () => page.querySelector('[role=status]')?.textContent?.trim();
  const alerts = () =>
    [...page.querySelectorAll('[role=alert]')].map((alert) => alert.textContent?.trim());

  async function load(tasks: object[] = []) {
    http.expectOne({ method: 'GET', url: TASKS }).flush({ tasks });
    await fixture.whenStable();
  }

  async function type(title: string) {
    field().value = title;
    field().dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  async function submit() {
    page.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
  }

  const sent = () => http.expectOne({ method: 'POST', url: TASKS });

  it('AC-8: shows the form and list only once the tasks have loaded', async () => {
    expect(status()).toBe('Loading tasks…');
    expect(field()).toBeNull();

    await load([bread, milk]);

    expect(field()).not.toBeNull();
    expect(titles()).toEqual(['Buy bread', 'Buy milk']);
    expect(page.textContent).not.toContain('No tasks yet.');
  });

  it('AC-8: says when there are no tasks', async () => {
    await load();

    expect(page.textContent).toContain('No tasks yet. Add your first one above.');
    expect(titles()).toEqual([]);
  });

  it('AC-8: puts a new task first, then clears and focuses the field', async () => {
    await load([milk]);
    await type('  Buy bread ');
    await submit();

    const req = sent();
    expect(req.request.body).toEqual({ title: 'Buy bread' });
    expect(titles()).toEqual(['Buy milk']);
    req.flush({ task: bread });
    await fixture.whenStable();

    expect(titles()).toEqual(['Buy bread', 'Buy milk']);
    expect(field().value).toBe('');
    expect(document.activeElement).toBe(field());
    expect(status()).toBe('Task added.');
  });

  it('AC-14: clears the status while the next task is sent, so it is announced again', async () => {
    await load();
    await type('Buy milk');
    await submit();
    sent().flush({ task: milk });
    await type('Buy bread');
    await submit();

    expect(status()).toBe('');
    sent().flush({ task: bread });
    await fixture.whenStable();
    expect(status()).toBe('Task added.');
  });

  it.each([
    ['', 'Title is required.'],
    ['   ', 'Title is required.'],
    ['x'.repeat(201), 'Title must be at most 200 characters.'],
  ])('AC-10: rejects %j', async (title, message) => {
    await load();
    await type(title);
    await submit();

    const error = page.querySelector(`#${field().getAttribute('aria-describedby')}`);
    expect(error?.textContent?.trim()).toBe(message);
    expect(field().getAttribute('aria-invalid')).toBe('true');
    http.expectNone({ method: 'POST', url: TASKS });
  });

  it('AC-10: accepts 200 characters and removes the earlier error', async () => {
    await load();
    await submit();
    expect(alerts()).toEqual(['Title is required.']);

    await type(` ${'x'.repeat(200)} `);
    await submit();

    expect(alerts()).toEqual([]);
    expect(field().getAttribute('aria-invalid')).toBe('false');
    expect(sent().request.body).toEqual({ title: 'x'.repeat(200) });
  });

  it('shows no error when an empty field is left', async () => {
    await load();
    field().dispatchEvent(new Event('blur'));
    await fixture.whenStable();

    expect(alerts()).toEqual([]);
  });

  it('AC-11: shows loading and sends one request when submitted twice', async () => {
    await load();
    await type('Buy milk');
    await submit();

    expect(button().disabled).toBe(true);
    expect(button().getAttribute('aria-busy')).toBe('true');
    expect(field().readOnly).toBe(true);
    await submit();
    sent();
  });

  it.each([
    [{ message: 'Something went wrong. Please try again.' }, 500],
    [new ProgressEvent('error'), 0],
  ])('AC-11: shows why it failed, keeps the title and can be sent again', async (body, code) => {
    await load();
    await type('Buy milk');
    await submit();
    sent().flush(body, { status: code, statusText: 'Error' });
    await fixture.whenStable();

    const message =
      code === 0
        ? 'Could not reach the server. Please try again.'
        : 'Something went wrong. Please try again.';
    expect(alerts()).toEqual([message]);
    expect(field().value).toBe('Buy milk');
    expect(field().readOnly).toBe(false);
    expect(button().disabled).toBe(false);
    expect(titles()).toEqual([]);

    await submit();
    expect(alerts()).toEqual([]);
    sent().flush({ task: milk });
    await fixture.whenStable();
    expect(titles()).toEqual(['Buy milk']);
  });

  it('AC-12: shows an error in place of the form when the tasks cannot be loaded', async () => {
    http.expectOne(TASKS).flush(null, { status: 500, statusText: 'Error' });
    await fixture.whenStable();

    expect(alerts()).toEqual(['Could not load your tasks. Reload to try again.']);
    expect(field()).toBeNull();
    expect(page.textContent).not.toContain('No tasks yet.');
  });

  it('AC-13: shows HTML in a title as plain text', async () => {
    const title = '<img src="x" onerror="alert(1)"> <b>bold</b> &amp;';
    await load([{ id: '1', title }]);

    expect(titles()).toEqual([title]);
    expect(page.querySelector('li')?.children).toHaveLength(0);
  });
});
