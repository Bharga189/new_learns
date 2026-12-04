import { expect, test } from '@playwright/test';

const SESSION_KEY = 'e2e-flow.session';

test('guard → login → dashboard → toggle → reload → sign out', async ({ page }) => {
  // 1. The guard turns an anonymous visit into a redirect that remembers the target.
  await page.goto('/tasks');
  await expect(page).toHaveURL(/\/login\?returnUrl=%2Ftasks$/);
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();

  // 2. A rejected login stays on the page and shows the API message.
  await page.getByLabel('Password').fill('wrong-password');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('alert')).toHaveText('Invalid email or password');

  // 3. Every navigation since here carries the bearer token added by the interceptor.
  await page.getByLabel('Password').fill('password');
  await page.getByRole('button', { name: 'Sign in' }).click();

  await expect(page).toHaveURL(/\/tasks$/);
  await expect(page.getByRole('heading', { name: 'Team tasks' })).toBeVisible();
  await expect(page.getByTestId('task-item')).toHaveCount(5);
  await expect(page.getByText('demo@example.com').first()).toBeVisible();

  const firstTask = page.getByTestId('task-item').first();
  await expect(firstTask).not.toHaveClass(/\bdone\b/);

  // 4. A PATCH updates only that row, without reloading the list.
  await page.getByRole('button', { name: 'Mark Review signup flow as done' }).click();
  await expect(firstTask).toHaveClass(/\bdone\b/);

  // 5. The session is persisted, so a full reload keeps the user signed in.
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Team tasks' })).toBeVisible();
  await expect(page.getByTestId('task-item').first()).toHaveClass(/\bdone\b/);

  // 6. Signing out clears storage and the guard blocks the route again.
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/login$/);
  expect(await page.evaluate((key) => localStorage.getItem(key), SESSION_KEY)).toBeNull();

  await page.goto('/tasks');
  await expect(page).toHaveURL(/\/login\?returnUrl=%2Ftasks$/);
});

test('a token the API rejects is discarded and the user returns to login', async ({ page }) => {
  await page.addInitScript((key) => {
    localStorage.setItem(
      key,
      JSON.stringify({ token: 'revoked-token', user: { email: 'demo@example.com', name: 'Demo User' } }),
    );
  }, SESSION_KEY);

  await page.goto('/tasks');

  await expect(page).toHaveURL(/\/login/);
  expect(await page.evaluate((key) => localStorage.getItem(key), SESSION_KEY)).toBeNull();
});

test('task detail uses resolve and CanDeactivate guard', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill('demo@example.com');
  await page.getByLabel('Password').fill('password');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/tasks$/);

  await page.getByRole('link', { name: 'Review signup flow' }).click();
  await expect(page).toHaveURL(/\/tasks\/1$/);
  await expect(page.getByRole('heading', { name: 'Review signup flow' })).toBeVisible();
  await expect(page.getByTestId('task-notes')).toBeVisible();

  const originalNotes = await page.getByTestId('task-notes').inputValue();
  const nextNotes = originalNotes === 'Updated from E2E' ? 'Check redirect and error states.' : 'Updated from E2E';
  await page.getByTestId('task-notes').fill(nextNotes);

  page.once('dialog', async (dialog) => {
    expect(dialog.message()).toContain('unsaved notes');
    await dialog.dismiss();
  });
  await page.getByRole('link', { name: '← Back to tasks' }).click();
  await expect(page).toHaveURL(/\/tasks\/1$/);

  await page.getByTestId('save-notes').click();
  await expect(page.getByTestId('saved-message')).toHaveText('Notes saved.');

  await page.getByRole('link', { name: '← Back to tasks' }).click();
  await expect(page).toHaveURL(/\/tasks$/);
});
