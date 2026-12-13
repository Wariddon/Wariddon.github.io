import { test, expect } from '@playwright/test';

test('จำลองบริการหยุดชั่วคราว', async ({ page }) => {
  await page.route('**/tickets', route => route.fulfill({
    status: 503, contentType: 'text/html; charset=utf-8',
    body: '<p role="alert">ระบบพักชั่วคราว</p>'
  }));
  await page.goto('/');
  await page.getByLabel('หัวข้อแจ้งซ่อม').fill('ไฟดับ');
  const reply = page.waitForResponse(r => r.url().endsWith('/tickets'));
  await page.getByRole('button', { name: 'ส่งคำขอ' }).click();
  expect((await reply).status()).toBe(503);
  await expect(page.getByRole('alert')).toHaveText('ระบบพักชั่วคราว');
  await expect(page.getByRole('status')).toHaveCount(0);
});
