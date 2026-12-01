const { test, expect } = require('@playwright/test');

test.use({ timezoneId: 'Europe/Istanbul' });

test('the school schedule shows today, keeps past lessons and marks the current slot', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-01T06:20:00Z'));
  await page.addInitScript(() => {
    const config = JSON.stringify({
      night: { enabled: false }, rules: [], shortcuts: [],
      pages: [{ id: 'school-test', title: 'Ders Programı', widgets: [
        { id: 'schedule', type: 'school-schedule', x: 0, y: 0, w: 12, h: 6, options: {
          schedule: ['2 09:10-09:50 Matematik', '2 08:30-09:10 Türkçe', '3 09:10-09:50 Fen', '2 10:00-09:50 Geçersiz'],
        } },
      ] }],
    });
    localStorage.setItem('cfg', config);
    localStorage.setItem('pb-demo-config', config);
  });
  await page.goto('/panel/');
  const schedule = page.locator('[data-id="school-test"] .w-school-schedule');
  await expect(schedule.locator('.ag-title')).toHaveText(['Türkçe', 'Matematik']);
  await expect(schedule.locator('.ag-time')).toHaveText(['08:30–09:10', '09:10–09:50']);
  await expect(schedule.locator('.ag-row.now')).toContainText('Matematik');
  await expect(schedule).toContainText('1 geçersiz satır');
  await page.clock.setFixedTime(new Date('2026-12-02T06:20:00Z'));
  await expect(schedule.locator('.ag-title')).toHaveText(['Fen']);
});

test('the settings editor saves weekly schedule lines for the panel', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-01T06:20:00Z'));
  await page.goto('/settings/#pages');
  await page.waitForFunction(() => cfg && cfg.pages);
  const pageId = await page.evaluate(() => {
    const panelPage = curPage();
    panelPage.widgets = [{ id: 'schedule', type: 'school-schedule', x: 0, y: 0, w: 12, h: 6 }];
    selWidget = 0;
    renderInspector();
    return panelPage.id;
  });
  const input = page.locator('#inspector .field', { hasText: '1=Pazartesi' }).locator('textarea');
  await input.fill('2 08:00-08:25 Okul girişi\n2 09:10-09:30 Teneffüs\n2 15:00-15:15 Okul çıkışı');
  await page.locator('#save').click();
  await expect(page.locator('#save')).toBeDisabled();

  await page.goto('/panel/');
  const schedule = page.locator(`[data-id="${pageId}"] .w-school-schedule`);
  await expect(schedule.locator('.ag-title')).toHaveText(['Okul girişi', 'Teneffüs', 'Okul çıkışı']);
});
