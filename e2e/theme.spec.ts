import { expect, type Page, test } from '@playwright/test';

const background = (page: Page) =>
  page.evaluate(() => getComputedStyle(document.body).backgroundImage);

for (const device of ['light', 'dark'] as const) {
  const other = device === 'light' ? 'dark' : 'light';

  test.describe(`AC-22: ${device} device`, () => {
    test.use({ colorScheme: device });

    test('follows the device until the toggle is used, then keeps the choice', async ({ page }) => {
      const root = page.locator('html');
      await page.goto('/signin');
      await expect(root).toHaveAttribute('data-theme', device);
      const before = await background(page);

      await page.getByRole('button', { name: `Switch to ${other} mode` }).click();
      await expect(root).toHaveAttribute('data-theme', other);
      expect(await background(page)).not.toBe(before);

      await page.reload();
      await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
      await expect(root).toHaveAttribute('data-theme', other);
    });

    test('follows the device when it changes', async ({ page }) => {
      await page.goto('/signin');
      await expect(page.getByRole('button', { name: `Switch to ${other} mode` })).toBeVisible();
      await page.emulateMedia({ colorScheme: other });
      await expect(page.locator('html')).toHaveAttribute('data-theme', other);
    });
  });
}
