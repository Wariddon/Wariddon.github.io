import { test, expect } from '@playwright/test';

test('อักขระพิเศษต้องแสดงเป็นข้อความเดิม', async ({ page }) => {
  await page.goto('/');
  const title = 'สาย USB & HDMI <สำรอง>';
  await page.getByLabel('หัวข้อแจ้งซ่อม').fill(title);
  await page.getByRole('button', { name: 'ส่งคำขอ' }).click();
  await expect(page.getByRole('status')).toHaveText('รับเรื่องแล้ว · ' + title);
});
