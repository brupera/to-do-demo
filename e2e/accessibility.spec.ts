import { randomUUID } from 'node:crypto';
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

const PASSWORD = 'your-password';
const API = 'http://localhost:3000/api/auth';
const PAGES = ['/signin', '/signup', '/home'];

/** Opens a page ready to check. For /home that means signed in, with the longest allowed name. */
async function open(page: Page, path: string) {
  await page.goto('/signin');
  if (path === '/home') {
    const account = { email: `${randomUUID()}@example.com`, password: PASSWORD };
    await page.request.post(`${API}/register`, { data: { ...account, name: 'A'.repeat(100) } });
    const { token } = await (await page.request.post(`${API}/login`, { data: account })).json();
    await page.evaluate((value) => localStorage.setItem('token', value), token);
  }
  await page.goto(path);
  await expect(page).toHaveURL(path);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
}

async function expectNoViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(violations.map(({ id, nodes }) => ({ id, html: nodes.map((n) => n.html) }))).toEqual([]);
}

for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(`AC-23: ${colorScheme} theme`, () => {
    test.use({ colorScheme });

    for (const path of PAGES) {
      test(`${path} has no WCAG A or AA violations`, async ({ page }) => {
        await open(page, path);
        await expectNoViolations(page);
        if (path !== '/home') {
          await page.locator('button[type=submit]').click();
          await expect(page.locator('.error').first()).toBeVisible();
          await expectNoViolations(page);
        }
      });
    }
  });
}

test('AC-23: both forms can be completed by keyboard alone', async ({ page }) => {
  const email = `${randomUUID()}@example.com`;
  const tabTo = async (label: string) => {
    for (let presses = 0; presses < 12; presses++) {
      await page.keyboard.press('Tab');
      const name = await page.evaluate(() => {
        const el = document.activeElement as HTMLInputElement | null;
        return el?.labels?.[0]?.textContent?.trim() || el?.textContent?.trim();
      });
      if (name === label) return;
    }
    throw new Error(`Tab never reached "${label}"`);
  };

  await open(page, '/signup');
  for (const [label, value] of [
    ['Name', 'Ada'],
    ['Email', email],
    ['Password', PASSWORD],
    ['Confirm password', PASSWORD],
  ]) {
    await tabTo(label);
    await page.keyboard.type(value);
  }
  await tabTo('Create account');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/signin');

  await tabTo('Email');
  await page.keyboard.type(email);
  await tabTo('Password');
  await page.keyboard.type(PASSWORD);
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/home');
});

for (const width of [320, 768, 1280]) {
  test(`AC-24: nothing scrolls sideways at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    for (const path of PAGES) {
      await open(page, path);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, path).toBe(0);
    }
  });
}

for (const [width, cardWidth] of [
  [320, 288],
  [1280, 416],
]) {
  test(`NFR-8: the card is ${cardWidth}px wide on every page at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    for (const path of PAGES) {
      await open(page, path);
      const box = await page.locator('.card').boundingBox();
      expect(box?.width, path).toBe(cardWidth);
    }
  });
}
