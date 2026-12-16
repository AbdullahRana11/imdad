import { expect, test } from '@playwright/test';

const ROUTES = [
  '/operations',
  '/policy',
  '/audit',
  '/settings',
  '/help',
  '/privacy',
  '/terms',
  '/styleguide',
  '/nonexistent-route',
];

for (const route of ROUTES) {
  test(`renders route ${route} cleanly without errors and shows safety disclosures`, async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => consoleErrors.push(err.message));

    await page.goto(route);
    await expect(page.getByText('Simulation only').first()).toBeVisible();
    await expect(page.locator('footer').getByText(/Not approved by or connected to Rescue 1122/i)).toBeVisible();
    expect(consoleErrors).toEqual([]);
  });
}
