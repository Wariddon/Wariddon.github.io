import { test, expect } from '@playwright/test';

test('ผู้เยี่ยมชมเปิดคิวช่างโดยตรง', async ({ page }) => {
  const r = await page.goto('/staff');
  expect(r?.status()).toBe(403);
  await expect(page.getByRole('alert')).toHaveText('เฉพาะช่าง');
  await expect(page.getByText(/LAB-17/)).toHaveCount(0);
});

test('เปิดคิวใน context ใหม่ด้วยสถานะช่างจำลอง', async ({ page, browser, baseURL }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'เข้าเป็นช่างจำลอง' }).click();
  await expect(page).toHaveURL(/\/staff$/);
  const state = await page.context().storageState();
  const staff = await browser.newContext({ baseURL, storageState: state });
  try {
    const next = await staff.newPage();
    const r = await next.goto('/staff');
    expect(r?.status()).toBe(200);
    await expect(next.getByRole('listitem')).toHaveText('LAB-17 · เปลี่ยนสายจอ');
  } finally {
    await staff.close();
  }
});
