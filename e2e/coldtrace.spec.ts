import path from 'node:path';
import { test, expect } from '@playwright/test';

const screenshotDir = process.env.COLDTRACE_SCREENSHOT_DIR ?? path.join(process.cwd(), 'artifacts');

const note = 'RACK-02 low-suction lockout at 02:10. Compared transducer reading against the digital manifold. Replaced the failed transducer with the same model. Restored power and verified sensor reading; monitor the next two compressor cycles.';

test('technician can create, review, persist, and hand off a service record', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Shift overview', exact: true })).toBeVisible();
  await expect(page.getByText('Attention queue', { exact: true })).toBeVisible();
  await page.screenshot({ path: screenshotDir + '/overview-desktop.png', fullPage: true });

  await page.getByRole('button', { name: 'New record', exact: true }).click();
  await page.getByLabel('Technician', { exact: true }).fill('Test Tech');
  await page.getByLabel('What did you observe and do?').fill(note);
  await page.getByRole('button', { name: 'Local draft', exact: true }).click();
  await expect(page.getByText('Local structured draft', { exact: true })).toBeVisible();
  await expect(page.getByLabel('Status', { exact: true })).toHaveValue('monitoring');
  await expect(page.locator('.draft-section h3').filter({ hasText: 'Observed' })).toBeVisible();
  await page.screenshot({ path: screenshotDir + '/record-review.png', fullPage: true });
  await page.getByRole('button', { name: 'Approve & save record' }).click();

  await expect(page.getByText('Record saved to RACK-02.')).toBeVisible();
  const stored = await page.evaluate(() => localStorage.getItem('coldtrace.workspace.v1'));
  expect(stored).toContain(note);
  await page.reload();
  await expect(page.getByText('Attention queue', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Review shift handoff' }).click();
  await expect(page.getByRole('heading', { name: 'Next-shift handoff' })).toBeVisible();
  await expect(page.locator('.handoff-document')).toContainText('RACK-02');
  await expect(page.locator('.handoff-document')).toContainText('Monitor the next two compressor cycles');
  await page.screenshot({ path: screenshotDir + '/handoff.png', fullPage: true });
  await page.getByRole('button', { name: 'Close handoff' }).click();

  await page.getByRole('button', { name: 'All records', exact: true }).click();
  await expect(page.locator('.records-panel')).toContainText(note.split('.')[0]);
  expect(errors).toEqual([]);
});

test('mobile dashboard and composer remain usable without horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Shift overview', exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: screenshotDir + '/overview-mobile.png', fullPage: true });
  await page.getByRole('button', { name: 'New record', exact: true }).click();
  await page.getByLabel('What did you observe and do?').fill('Checked supply fan VFD. Verified airflow and returned the unit to service.');
  await page.getByRole('button', { name: 'Local draft', exact: true }).click();
  await expect(page.getByLabel('Status', { exact: true })).toHaveValue('resolved');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: screenshotDir + '/review-mobile.png', fullPage: true });
});
