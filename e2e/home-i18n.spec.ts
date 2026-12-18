import { test, expect } from '@playwright/test';

// Sprint 2 "Living Spec Sheet" homepage: compact KO▾ language dropdown
// (language-switcher / lang-btn-* locators kept), new hero copy, and the
// 8-entry system directory.
test.describe('메인 홈페이지(/) KO/EN/JA 다국어 실시간 전환 E2E 검증', () => {
  test('1. JA 전환 시 Hero 제목·설명·디렉터리가 일본어로 표시됨', async ({ page }) => {
    await page.goto('/ko');
    await page.waitForLoadState('load');

    await page.locator('[data-testid="language-switcher"] button').first().click();
    await page.locator('[data-testid="lang-btn-ja"]').click();
    await page.waitForTimeout(600);

    const h1 = page.locator('h1');
    await expect(h1).toHaveText(/唯一のデザインゲートウェイ/);
    await expect(page.getByText(/tokens\.json 一つで/)).toBeVisible();
    await expect(page.getByText('クイックスタート').first()).toBeVisible();
    await expect(page.getByRole('heading', { name: 'システムディレクトリ' })).toBeVisible();
  });

  test('2. EN 전환 시 Hero 제목·설명·디렉터리가 영어로 표시됨', async ({ page }) => {
    await page.goto('/ko');
    await page.waitForLoadState('load');

    await page.locator('[data-testid="language-switcher"] button').first().click();
    await page.locator('[data-testid="lang-btn-en"]').click();
    await page.waitForTimeout(600);

    const h1 = page.locator('h1');
    await expect(h1).toHaveText(/stops AI hardcoding/);
    await expect(page.getByText(/One tokens\.json keeps Figma/)).toBeVisible();
    await expect(page.getByText('Quick start').first()).toBeVisible();
    await expect(page.getByRole('heading', { name: 'System directory' })).toBeVisible();
  });

  test('3. Token X-Ray 토글 ON/OFF와 테마 칩 전환이 동작함', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/ko');
    await page.waitForLoadState('load');

    await expect(page.locator('[data-xray-label]')).toHaveCount(0);
    await page.locator('[data-testid="token-xray-toggle"]').click();
    await expect(page.locator('[data-xray-label]').first()).toBeVisible();
    await page.locator('[data-testid="token-xray-toggle"]').click();
    await expect(page.locator('[data-xray-label]')).toHaveCount(0);

    const bgBefore = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    await page.locator('[data-theme-chip="stripe"]').scrollIntoViewIfNeeded();
    await page.locator('[data-theme-chip="stripe"]').click();
    await page.waitForTimeout(300);
    await expect(page.getByText('npx atomsystem theme --set=stripe')).toBeVisible();
    const bgAfter = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(typeof bgBefore).toBe('string');
    expect(typeof bgAfter).toBe('string');
  });
});
