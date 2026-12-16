import { randomUUID } from 'node:crypto';
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

const PASSWORD = 'your-password';
const API = 'http://localhost:3000/api';
const EMPTY = 'No tasks yet. Add your first one above.';

const field = (page: Page) => page.getByLabel('New task', { exact: true });
const addButton = (page: Page) => page.getByRole('button', { name: /^Add/ });
const tasks = (page: Page) => page.getByRole('list', { name: 'Your tasks' }).getByRole('listitem');

/** Creates an account through the API, then opens /home signed in to it. */
async function openHome(page: Page, titles: string[] = []) {
  const account = { email: `${randomUUID()}@example.com`, password: PASSWORD };
  await page.request.post(`${API}/auth/register`, { data: { ...account, name: 'Ada' } });
  const { token } = await (await page.request.post(`${API}/auth/login`, { data: account })).json();
  for (const title of titles) {
    const headers = { Authorization: `Bearer ${token}` };
    const res = await page.request.post(`${API}/tasks`, { headers, data: { title } });
    expect(res.status()).toBe(201);
  }
  await page.goto('/signin');
  await page.evaluate((value) => localStorage.setItem('token', value), token);
  await page.goto('/home');
  await expect(page.getByRole('heading', { name: 'Welcome, Ada' })).toBeVisible();
  return account;
}

test('AC-8, AC-9: added tasks appear newest first and are still there after signing in again', async ({
  page,
}) => {
  const account = await openHome(page);
  await expect(page.getByText(EMPTY)).toBeVisible();

  for (const title of ['Buy milk', 'Buy bread']) {
    await field(page).fill(title);
    await addButton(page).click();
    await expect(tasks(page).first()).toHaveText(title);
    await expect(field(page)).toHaveValue('');
    await expect(field(page)).toBeFocused();
  }
  await expect(tasks(page)).toHaveText(['Buy bread', 'Buy milk']);
  await expect(page.getByText(EMPTY)).toBeHidden();

  await page.getByRole('button', { name: 'Logout' }).click();
  await expect(page).toHaveURL('/signin');
  await page.getByLabel('Email', { exact: true }).fill(account.email);
  await page.getByLabel('Password', { exact: true }).fill(account.password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(tasks(page)).toHaveText(['Buy bread', 'Buy milk']);
});

test('AC-10: an invalid title shows an error and sends nothing', async ({ page }) => {
  await openHome(page);
  await expect(field(page)).toBeVisible();
  const sent: string[] = [];
  page.on('request', (req) => {
    if (req.method() === 'POST') sent.push(req.url());
  });

  await addButton(page).click();
  await expect(field(page)).toHaveAccessibleDescription('Title is required.');
  await field(page).fill('x'.repeat(201));
  await addButton(page).click();
  await expect(field(page)).toHaveAccessibleDescription('Title must be at most 200 characters.');

  expect(sent).toEqual([]);
});

test('AC-11: the button shows loading, then a failed task can be sent again', async ({ page }) => {
  await openHome(page);
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route('**/api/tasks', async (route) => {
    await held;
    await route.abort();
  });

  await field(page).fill('Buy milk');
  await addButton(page).click();
  await expect(addButton(page)).toBeDisabled();
  await expect(addButton(page)).toHaveAttribute('aria-busy', 'true');
  release();

  await expect(page.getByRole('alert')).toHaveText('Could not reach the server. Please try again.');
  await expect(field(page)).toHaveValue('Buy milk');
  await page.unroute('**/api/tasks');
  await addButton(page).click();
  await expect(tasks(page)).toHaveText(['Buy milk']);
  await expect(page.getByRole('alert')).toBeHidden();
});

test('AC-12: if the tasks cannot be loaded, the welcome and Logout still work', async ({
  page,
}) => {
  await page.route('**/api/tasks', (route) => route.abort());
  await openHome(page);

  await expect(page.getByRole('alert')).toHaveText(
    'Could not load your tasks. Reload to try again.',
  );
  await expect(field(page)).toBeHidden();
  await page.getByRole('button', { name: 'Logout' }).click();
  await expect(page).toHaveURL('/signin');
});

for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(`AC-14: ${colorScheme} theme`, () => {
    test.use({ colorScheme });

    test('/home has no WCAG A or AA violations in any state', async ({ page }) => {
      const expectNoViolations = async () => {
        const { violations } = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
          .analyze();
        expect(violations.map(({ id, nodes }) => ({ id, html: nodes.map((n) => n.html) }))).toEqual(
          [],
        );
      };

      await openHome(page);
      await expect(page.getByText(EMPTY)).toBeVisible();
      await expectNoViolations();

      await addButton(page).click();
      await expect(page.getByRole('alert')).toBeVisible();
      await expectNoViolations();

      await field(page).fill('Buy milk');
      await addButton(page).click();
      await expect(tasks(page)).toHaveText(['Buy milk']);
      await expectNoViolations();
    });
  });
}

test('AC-14: a task can be added by keyboard alone, and is announced', async ({ page }) => {
  await openHome(page);
  await expect(field(page)).toBeVisible();
  for (let presses = 0; presses < 6; presses++) {
    await page.keyboard.press('Tab');
    if (await field(page).evaluate((el) => el === document.activeElement)) break;
  }
  await expect(field(page)).toBeFocused();

  await page.keyboard.type('Buy milk');
  await page.keyboard.press('Enter');
  await expect(tasks(page)).toHaveText(['Buy milk']);
  await expect(page.getByRole('status')).toHaveText('Task added.');

  // Focus is back in the field, so the next one can be typed straight away and sent with the button.
  await page.keyboard.type('Buy bread');
  await page.keyboard.press('Tab');
  await expect(addButton(page)).toBeFocused();
  await page.keyboard.press('Space');
  await expect(tasks(page)).toHaveText(['Buy bread', 'Buy milk']);
  await expect(field(page)).toBeFocused();
});

for (const width of [320, 768, 1280]) {
  test(`AC-15: a long title does not scroll sideways at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    const title = 'W'.repeat(200);
    await openHome(page, [title]);
    await expect(tasks(page)).toHaveText([title]);

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
    const card = await page.locator('.card').boundingBox();
    const item = await tasks(page).first().boundingBox();
    expect(item!.x + item!.width).toBeLessThanOrEqual(card!.x + card!.width);
  });
}
