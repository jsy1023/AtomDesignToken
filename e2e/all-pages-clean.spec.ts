import { test, expect } from '@playwright/test';

test.describe('전체 페이지 렌더링 및 다국어/네비게이션 E2E 스모크 검증', () => {
  test.beforeEach(async ({ page }) => {
    test.setTimeout(45000);
    await page.addInitScript(() => {
      window.localStorage.clear();
    });
  });

  test('1. 메인 랜딩 페이지(/ko) 히어로 및 핵심 네비게이션 렌더링', async ({ page }) => {
    await page.goto('/ko', { waitUntil: 'domcontentloaded' });
    const h1 = page.locator('h1');
    await expect(h1).toBeVisible();
    await expect(h1).toContainText(/디자인 게이트웨이/);
    await expect(page.locator('main').getByText('npx atomsystem init').first()).toBeVisible();
    await expect(page.getByRole('link', { name: /빠른 시작/i }).first()).toBeVisible();
  });

  test('2. 다국어 전환 (/ko -> /en -> /ja) 검증', async ({ page }) => {
    // Mobile (<sm) hides the header language switcher; it lives in the
    // mobile menu instead, so open the menu when no locale button shows.
    const switchLocale = async (label: string) => {
      // Header language control is a KO▾ dropdown (Sprint 2); on mobile it
      // lives inside the menu instead.
      const switcher = page.locator('[data-testid="language-switcher"] button').filter({ visible: true });
      if ((await switcher.count()) > 0) {
        await switcher.first().click();
        await page.locator(`[data-testid="lang-btn-${label.toLowerCase()}"]`).click();
        return;
      }
      await page.getByRole('button', { name: /메뉴 열기|Open menu|メニューを開く/ }).click();
      await page.getByRole('button', { name: label, exact: true }).filter({ visible: true }).first().click();
    };
    await page.goto('/ko', { waitUntil: 'domcontentloaded' });
    await switchLocale('EN');
    await page.waitForURL('**/en');
    await expect(page.locator('h1')).toContainText(/design gateway/i);

    await switchLocale('JA');
    await page.waitForURL('**/ja');
    await expect(page.locator('h1')).toContainText(/デザインゲートウェイ/);
  });

  test('3. 디자인 토큰 페이지(/ko/tokens) 명세 렌더링', async ({ page }) => {
    await page.goto('/ko/tokens', { waitUntil: 'domcontentloaded' });
    const h1 = page.locator('h1');
    await expect(h1).toBeVisible();
    await expect(h1).toContainText(/토큰/i);
  });

  test('4. 컴포넌트 문서(/ko/components/button) 상세 페이지 렌더링', async ({ page }) => {
    await page.goto('/ko/components', { waitUntil: 'domcontentloaded' });
    const detailLink = page.locator('a[href$="/components/button"]').first();
    await expect(detailLink).toHaveCount(1);
    await page.goto('/ko/components/button', { waitUntil: 'domcontentloaded' });
    const h1 = page.locator('h1');
    await expect(h1).toBeVisible();
    await expect(h1).toContainText(/버튼|Button/i);
  });

  test('5. UX 패턴 문서(/ko/patterns) 렌더링', async ({ page }) => {
    await page.goto('/ko/patterns', { waitUntil: 'domcontentloaded' });
    const h1 = page.locator('h1');
    await expect(h1).toBeVisible();
  });

  test('6. 디자인 블록 허브(/ko/blocks) 카탈로그 렌더링', async ({ page }) => {
    await page.goto('/ko/blocks', { waitUntil: 'domcontentloaded' });
    const h1 = page.locator('h1');
    await expect(h1).toBeVisible();
    await expect(h1).toContainText(/디자인 블록/i);
  });

  test('7. 라이브러리 가이드(/ko/guide) 기술 문서 렌더링', async ({ page }) => {
    await page.goto('/ko/guide', { waitUntil: 'domcontentloaded' });
    const h1 = page.locator('h1');
    await expect(h1).toBeVisible();
  });

  test('8. 설계 원칙(/ko/principles) 및 모션(/ko/motion) 및 디펜던시(/ko/dependencies) 렌더링', async ({ page }) => {
    await page.goto('/ko/principles', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('h1')).toContainText(/디자인 시스템 설계 원칙/i);

    await page.goto('/ko/motion', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('h1')).toContainText(/모션/i);
    await expect(page.getByRole('button', { name: /재생/i })).toBeVisible();

    await page.goto('/ko/dependencies', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('h1')).toContainText(/디펜던시|Dependencies/i);
    await expect(page.getByText('Zero Runtime Dependency').first()).toBeVisible();
  });
});
