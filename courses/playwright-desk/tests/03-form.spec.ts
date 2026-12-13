import { test, expect } from '@playwright/test';

for (const [input, ok] of [['  จอไม่ติด  ', true], ['', false], ['   ', false]] as const) {
  test('ตรวจหัวข้อ ' + JSON.stringify(input), async ({ page }) => {
    await page.goto('/');
    await page.getByLabel('หัวข้อแจ้งซ่อม').fill(input);
    const reply = page.waitForResponse(r =>
      r.url().endsWith('/tickets') && r.request().method() === 'POST'
    );
    await page.getByRole('button', { name: 'ส่งคำขอ' }).click();
    expect((await reply).status()).toBe(ok ? 200 : 422);
    await expect(page.getByRole(ok ? 'status' : 'alert')).toHaveText(
      ok ? 'รับเรื่องแล้ว · จอไม่ติด' : 'กรุณาระบุหัวข้อ'
    );
    await expect(page.getByRole(ok ? 'alert' : 'status')).toHaveCount(0);
  });
}
