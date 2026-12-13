import { test, expect } from '@playwright/test';

test('ตรวจหัวข้อก่อนส่ง', async ({ page }) => {
  await page.goto('/');
  const title = page.getByLabel('หัวข้อแจ้งซ่อม');
  await title.fill('จอไม่ติด');
  await expect(title).toHaveValue('จอไม่ติด');
  await expect(page.getByRole('button', {
    name: 'ส่งคำขอ', exact: true
  })).toBeEnabled();
  await expect(page.getByRole('status')).toHaveCount(0);
});
