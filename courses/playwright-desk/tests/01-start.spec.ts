import { test, expect } from '@playwright/test';

test('เปิดหน้าแจ้งซ่อมได้', async ({ page }) => {
  const response = await page.goto('/');
  expect(response?.status()).toBe(200);
  await expect(page.getByRole('heading', {
    name: 'แจ้งซ่อมอุปกรณ์'
  })).toBeVisible();
});
