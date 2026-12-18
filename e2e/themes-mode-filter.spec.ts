import { test, expect } from '@playwright/test';

// Sprint 3: /themes mode filter (전체 | Light | Dark) beside the category
// filter, plus applying a theme from the filtered list.
test.describe('Sprint 3 /themes 모드 필터 + 적용', () => {
  test.beforeEach(async ({ page }) => {
    test.setTimeout(60000);
    await page.addInitScript(() => window.localStorage.clear());
  });

  test('Dark 필터는 dark 테마만, Light 필터는 light 테마만 보여준다', async ({ page }) => {
    await page.goto('/ko/themes', { waitUntil: 'domcontentloaded' });
    const cards = page.locator('[data-theme-preview]');
    await expect(cards.first()).toBeVisible();
    const total = await cards.count();
    expect(total).toBeGreaterThan(0);

    const filter = page.getByTestId('theme-mode-filter');
    await expect(filter).toBeVisible();

    await filter.locator('[data-mode="dark"]').click();
    await expect(cards.first()).toBeVisible();
    const darkCount = await cards.count();
    expect(darkCount).toBeGreaterThan(0);
    expect(darkCount).toBeLessThan(total);
    for (let i = 0; i < darkCount; i += 1) {
      await expect(cards.nth(i)).toHaveAttribute('data-theme-mode', 'dark');
    }
    // Primary action text is the WCAG onPrimary pick, not the page bg.
    const action = cards.first().locator('[data-primary-action]');
    const color = await action.evaluate((el) => getComputedStyle(el).color);
    expect(['rgb(255, 255, 255)', 'rgb(17, 17, 17)']).toContain(color);

    // Apply the first dark theme from the filtered list.
    await cards.first().getByRole('button', { name: /적용/ }).first().click();
    await expect(cards.first().getByRole('button', { name: /적용/ }).first()).toContainText('적용됨');

    await filter.locator('[data-mode="light"]').click();
    await expect(cards.first()).toBeVisible();
    const lightCount = await cards.count();
    expect(lightCount).toBeGreaterThan(0);
    expect(lightCount + darkCount).toBe(total);
    for (let i = 0; i < lightCount; i += 1) {
      await expect(cards.nth(i)).toHaveAttribute('data-theme-mode', 'light');
    }

    await filter.locator('[data-mode="all"]').click();
    await expect(cards).toHaveCount(total);
  });
});
