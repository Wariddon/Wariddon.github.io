import { test, expect } from '@playwright/test';

test('แก้หัวข้อหลังส่งฟอร์มว่าง', async ({ page }) => {
  await page.goto('/');
  const send = page.getByRole('button', { name: 'ส่งคำขอ' });
  await send.click();
  await expect(page.getByRole('alert')).toHaveText('กรุณาระบุหัวข้อ');
  await page.getByLabel('หัวข้อแจ้งซ่อม').fill('สายชาร์จขาด');
  await send.click();
  await expect(page.getByRole('status')).toHaveText('รับเรื่องแล้ว · สายชาร์จขาด');
  await expect(page.getByRole('alert')).toHaveCount(0);
});
