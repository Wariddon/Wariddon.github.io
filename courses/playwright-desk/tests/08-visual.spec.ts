import { test, expect } from '@playwright/test';

test.use({ viewport: { width: 390, height: 844 } });

test('ฟอร์มมือถือ @visual', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByLabel('หัวข้อแจ้งซ่อม')).toBeVisible();
  await expect(page.getByRole('main')).toHaveScreenshot('repair.png', {
    animations: 'disabled'
  });
});

test('หัวข้อยาวต้องไม่ดันหน้าจอ', async ({ page }) => {
  await page.goto('/');
  const title = 'A'.repeat(120);
  await page.getByLabel('หัวข้อแจ้งซ่อม').fill(title);
  await page.getByRole('button', { name: 'ส่งคำขอ' }).click();
  await expect(page.getByRole('status')).toHaveText('รับเรื่องแล้ว · ' + title);
  const overflow = await page.evaluate(() =>
    document.documentElement.scrollWidth > window.innerWidth
  );
  expect(overflow).toBe(false);
});
