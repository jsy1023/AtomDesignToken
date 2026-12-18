import { test, expect } from '@playwright/test';

// Phase 2 gate E2E: /themes live switch, /recipes code tab, header Cmd+K
// integrated search navigation, /studio gateway + .mcp.json, and no
// mobile header overflow.
test.describe('Phase 2 게이트웨이 (themes/recipes/Cmd+K/studio)', () => {
  test.beforeEach(async ({ page }) => {
    test.setTimeout(60000);
    await page.addInitScript(() => window.localStorage.clear());
  });

  test('/themes 테마 실시간 전환', async ({ page }) => {
    await page.goto('/ko/themes?q=1win', { waitUntil: 'domcontentloaded' });
    const card = page.locator('[data-theme-preview="1win"]');
    await expect(card).toBeVisible();
    await expect(page.locator('[data-theme-preview]')).toHaveCount(1);
    await card.getByRole('button', { name: /적용/ }).first().click();
    await expect(card.getByRole('button', { name: /적용/ }).first()).toContainText('적용됨');
  });

  test('/recipes 코드 탭 전환', async ({ page }) => {
    await page.goto('/ko/recipes?q=login', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('[data-recipe-card="login"]')).toBeVisible();
    await page.getByRole('tab', { name: /생성된 코드|코드/ }).click();
    await expect(page.getByTestId('recipe-generated-code')).toBeVisible();
    await expect(page.getByTestId('recipe-generated-code')).toContainText('Button');
  });

  test('헤더 Cmd+K 통합 검색으로 컴포넌트 이동', async ({ page }) => {
    await page.goto('/ko', { waitUntil: 'domcontentloaded' });
    await page.keyboard.press('Control+k');
    const dialog = page.getByRole('dialog', { name: /명령 팔레트/ });
    await expect(dialog).toBeVisible();
    await dialog.getByRole('combobox').fill('button');
    await dialog.getByRole('option', { name: /Button/ }).first().click();
    await page.waitForURL('**/ko/components/button');
  });

  test('헤더 검색 버튼으로 테마 이동 + 내비게이션 링크', async ({ page }) => {
    await page.goto('/ko', { waitUntil: 'domcontentloaded' });
    // Desktop nav links (hidden behind the mobile menu on small screens).
    await expect(page.locator('a[href$="/ko/themes"]').first()).toHaveCount(1);
    await expect(page.locator('a[href$="/ko/recipes"]').first()).toHaveCount(1);
    await page.getByTestId('site-search-open').click();
    const dialog = page.getByRole('dialog', { name: /명령 팔레트/ });
    await dialog.getByRole('combobox').fill('1win');
    await dialog.getByRole('option', { name: /1win/ }).first().click();
    await page.waitForURL('**/ko/themes?q=1win');
    await expect(page.locator('[data-theme-preview="1win"]')).toBeVisible();
  });

  test('/studio 게이트웨이 구조와 .mcp.json 복사 블록', async ({ page }) => {
    await page.goto('/ko/studio', { waitUntil: 'domcontentloaded' });
    const gateway = page.getByTestId('studio-gateway');
    await expect(gateway).toBeVisible();
    await expect(gateway).toContainText('Figma');
    await expect(gateway).toContainText('localhost:4000');
    await expect(gateway).toContainText('.mcp.json');
    await expect(gateway).toContainText('"atomsystem"');
    await expect(page.getByTestId('mcp-config-copy')).toBeVisible();
    // Sprint 3: 4-direction flow + doctor checklist.
    const flow = page.getByTestId('studio-gateway-flow');
    await expect(flow).toContainText('Figma');
    await expect(flow).toContainText('MCP');
    const checklist = page.getByTestId('studio-doctor-checklist');
    await expect(checklist).toBeVisible();
    await expect(checklist).toContainText('npx atomsystem doctor');
    await expect(checklist.locator('[data-doctor-check]')).toHaveCount(6);
    await expect(page.getByTestId('doctor-command-copy')).toBeVisible();
  });

  test('모바일 헤더 가로 오버플로 없음', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/ko/recipes', { waitUntil: 'domcontentloaded' });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
    await expect(page.getByTestId('site-search-open')).toBeVisible();
    // 8 nav groups must also fit at the lg breakpoint.
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.goto('/ko', { waitUntil: 'domcontentloaded' });
    const desktopOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(desktopOverflow).toBeLessThanOrEqual(0);
  });
});
