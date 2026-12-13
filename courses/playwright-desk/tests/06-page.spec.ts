import { test, expect, type Page } from '@playwright/test';

class RepairForm {
  constructor(private readonly page: Page) {}
  async submit(title: string) {
    await this.page.getByLabel('หัวข้อแจ้งซ่อม').fill(title);
    await this.page.getByRole('button', { name: 'ส่งคำขอ' }).click();
  }
}

test('แจ้งครั้งที่สองแล้วเห็นหัวข้อใหม่', async ({ page }) => {
  const form = new RepairForm(page);
  await page.goto('/');
  await form.submit('โต๊ะโยก');
  await expect(page.getByRole('status')).toHaveText('รับเรื่องแล้ว · โต๊ะโยก');
  await page.getByRole('link', { name: 'แจ้งอีกครั้ง' }).click();
  await expect(page.getByLabel('หัวข้อแจ้งซ่อม')).toHaveValue('');
  await form.submit('ขาเก้าอี้หลวม');
  await expect(page.getByRole('status')).toHaveText('รับเรื่องแล้ว · ขาเก้าอี้หลวม');
});
