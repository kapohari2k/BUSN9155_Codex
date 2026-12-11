import { expect, test } from '@playwright/test';
const query = 'enquire.html?from=assistant&fit=strong_fit&issue=suburb_mismatch&suburbs=Maylands_Bayswater&publisher=web_contact&email=private-marker&utm_source=local_lift';
test('handoff imports a safe editable draft, requires manual sending and keeps analytics silent before consent', async ({ page, context }) => {
  let loads = 0;
  await context.route('https://www.googletagmanager.com/**', route => { loads++; return route.fulfill({ contentType: 'text/javascript', body: '' }); });
  await page.goto(query);
  await expect(page.locator('#assistant-handoff')).toBeVisible();
  await expect(page.locator('#reason')).toHaveValue(/Fit verdict: Strong Fit[\s\S]*Maylands, Bayswater[\s\S]*Web contact/);
  await expect(page.locator('#email')).toHaveValue('');
  await expect(page.locator('#form-success')).toBeHidden();
  expect(loads).toBe(0);
  await page.getByRole('button', { name: 'Continue without analytics' }).click();
  await page.locator('#reason').fill('Owner reviewed and changed this draft.');
  expect(loads).toBe(0);
  await page.getByRole('button', { name: 'Analytics choices' }).click();
  await page.getByRole('button', { name: 'Allow analytics', exact: true }).click();
  await expect.poll(() => page.evaluate(() => window.dataLayer?.map(x => Array.from(x as ArrayLike<unknown>)).filter(x => x[0] === 'event' && x[1] === 'assistant_handoff_view'))).toHaveLength(1);
  const payload = JSON.stringify(await page.evaluate(() => window.dataLayer));
  expect(payload).toContain('strong_fit');
  for (const value of ['Maylands', 'Bayswater', 'private-marker', 'suburb_mismatch', 'web_contact']) expect(payload).not.toContain(value);
  expect(payload).toContain('utm_source=local_lift');
});
test('unknown URL values and HTML are never imported as text or markup', async ({ page }) => {
  await page.goto('enquire.html?from=assistant&fit=private-person&issue=%3Cimg%20src=x%3E&publisher=email@example.com&suburbs=private-person');
  await expect(page.locator('#reason')).toHaveValue(/Needs Human Review/);
  await expect(page.locator('#reason')).not.toHaveValue(/private-person|img|example.com/);
  await expect(page.locator('#assistant-handoff img')).toHaveCount(0);
});
test('ordinary enquiries remain empty and the handoff works on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('enquire.html');
  await expect(page.locator('#assistant-handoff')).toBeHidden();
  await expect(page.locator('#reason')).toHaveValue('');
  await page.goto(query);
  await expect(page.locator('#assistant-handoff')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
