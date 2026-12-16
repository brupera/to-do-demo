import { randomUUID } from 'node:crypto';
import { expect, type Page, test } from '@playwright/test';

const PASSWORD = 'your-password';
const NEUTRAL = 'If this email is new, your account is ready. Please sign in.';
const newEmail = () => `${randomUUID()}@example.com`;
const storedToken = (page: Page) => page.evaluate(() => localStorage.getItem('token'));

async function signUp(page: Page, email: string) {
  await page.goto('/signup');
  await page.getByLabel('Name', { exact: true }).fill('Ada');
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByLabel('Confirm password', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page).toHaveURL('/signin');
}

async function signIn(page: Page, email: string, password = PASSWORD) {
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
}

test('AC-13: sign up goes to /signin with the same message for new and known emails', async ({
  page,
}) => {
  const email = newEmail();
  for (let attempt = 0; attempt < 2; attempt++) {
    await signUp(page, email);
    await expect(page.getByRole('status')).toHaveText(NEUTRAL);
    expect(await storedToken(page)).toBeNull();
  }
});

test('AC-14, AC-15: sign in, see the welcome, reload, and log out', async ({ page }) => {
  const email = newEmail();
  await signUp(page, email);
  await signIn(page, email);

  await expect(page).toHaveURL('/home');
  await expect(page.getByRole('heading', { name: 'Welcome, Ada' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Welcome, Ada' })).toBeVisible();

  await page.getByRole('button', { name: 'Logout' }).click();
  await expect(page).toHaveURL('/signin');
  expect(await storedToken(page)).toBeNull();

  await page.goto('/home');
  await expect(page).toHaveURL('/signin');
});

test.describe('AC-16: visitors who are not signed in', () => {
  for (const path of ['/', '/home', '/no-such-page']) {
    test(`${path} goes to /signin`, async ({ page }) => {
      await page.goto(path);
      await expect(page).toHaveURL('/signin');
      await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
    });
  }

  test('/home goes to /signin with an expired token', async ({ page }) => {
    await page.goto('/signin');
    await page.evaluate(() => localStorage.setItem('token', `h.${btoa('{"exp":1}')}.s`));
    await page.goto('/home');
    await expect(page).toHaveURL('/signin');
  });
});

test('AC-17: a token the API rejects is removed and the user goes to /signin', async ({ page }) => {
  await page.goto('/signin');
  await page.evaluate(() => localStorage.setItem('token', `h.${btoa('{"exp":9999999999}')}.s`));

  const rejected = page.waitForResponse(
    (res) => res.url().endsWith('/auth/me') && res.request().method() === 'GET',
  );
  await page.goto('/home');

  expect((await rejected).status()).toBe(401);
  await expect(page).toHaveURL('/signin');
  expect(await storedToken(page)).toBeNull();
});

test('AC-19: invalid forms show inline errors and send nothing', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', (req) => {
    if (req.url().includes('/api/')) requests.push(req.url());
  });

  await page.goto('/signup');
  await page.getByRole('button', { name: 'Create account' }).click();
  for (const label of ['Name', 'Email', 'Password', 'Confirm password']) {
    await expect(page.getByLabel(label, { exact: true })).toHaveAccessibleDescription(/\S/);
  }
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByLabel('Confirm password', { exact: true }).fill('your-other-password');
  await expect(page.getByText('Passwords do not match.')).toBeVisible();

  await page.goto('/signin');
  await page.getByLabel('Email', { exact: true }).fill('not-an-email');
  await page.getByLabel('Email', { exact: true }).blur();
  await expect(page.getByText('Enter a valid email.')).toBeVisible();

  expect(requests).toEqual([]);
});

test('AC-20: the button shows loading, then a failed sign-in can be retried', async ({ page }) => {
  const email = newEmail();
  await signUp(page, email);

  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route('**/api/auth/login', async (route) => {
    await held;
    await route.continue();
  });
  await signIn(page, email, 'your-wrong-password');
  await expect(page.locator('button[type=submit]')).toBeDisabled();
  await expect(page.locator('button[type=submit]')).toHaveAttribute('aria-busy', 'true');
  release();

  await expect(page.getByRole('alert')).toHaveText('Email or password is incorrect.');
  await signIn(page, email);
  await expect(page).toHaveURL('/home');
});

test('AC-21: passwords can be shown, and the forms link to each other', async ({ page }) => {
  await page.goto('/signin');
  const password = page.getByLabel('Password', { exact: true });
  await password.fill(PASSWORD);
  await page.getByRole('button', { name: 'Show password' }).click();
  await expect(password).toHaveAttribute('type', 'text');
  await expect(password).toHaveValue(PASSWORD);
  await page.getByRole('button', { name: 'Hide password' }).click();
  await expect(password).toHaveAttribute('type', 'password');

  await page.getByRole('link', { name: 'Create an account' }).click();
  await expect(page).toHaveURL('/signup');
  await page.getByRole('link', { name: 'Sign in' }).click();
  await expect(page).toHaveURL('/signin');
});
