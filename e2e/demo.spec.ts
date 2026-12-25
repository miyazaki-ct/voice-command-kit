import { expect, test } from '@playwright/test';

test('loads the demo without page errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Control this demo with your voice.' })).toBeVisible();
  await expect(page.getByTestId('active-section')).toHaveText('dashboard');
  await expect(page.getByRole('button', { name: /voice control/i })).toBeVisible();
  expect(errors).toEqual([]);
});

test('manual commands control navigation and emit match events', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'open projects', exact: true }).click();
  await expect(page.getByTestId('active-section')).toHaveText('projects');
  await expect(page.getByTestId('event-log')).toContainText('matched → open projects');
});

test('typed enum commands update the theme', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'set theme dark', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.getByTestId('event-log')).toContainText('"theme":"dark"');
});

test('splat commands populate the search field', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'search for typed commands', exact: true }).click();
  await expect(page.getByLabel('Search query')).toHaveValue('typed commands');
  await expect(page.getByTestId('event-log')).toContainText('"query":"typed commands"');
});

test('command playground accepts free-form input', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Manual command').fill('open settings');
  await page.getByRole('button', { name: 'Run', exact: true }).click();
  await expect(page.getByTestId('active-section')).toHaveText('settings');
});
