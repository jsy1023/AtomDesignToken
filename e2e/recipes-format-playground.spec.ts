import { test, expect } from '@playwright/test';

// Sprint 3: /recipes React|HTML|Vue format switchers (code tab + Plan
// Playground) and live PlanPreview updates on valid JSON edits.
test.describe('Sprint 3 /recipes 포맷 전환 + 실시간 PlanPreview', () => {
  test.beforeEach(async ({ page }) => {
    test.setTimeout(60000);
    await page.addInitScript(() => window.localStorage.clear());
  });

  test('코드 탭 React|HTML|Vue 전환', async ({ page }) => {
    await page.goto('/ko/recipes?q=login', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('[data-recipe-card="login"]')).toBeVisible();
    await page.getByRole('tab', { name: /생성된 코드/ }).click();

    const code = page.getByTestId('recipe-generated-code');
    await expect(code).toBeVisible();
    await expect(code).toContainText("from '@/components/ui/");

    const switcher = page.getByTestId('recipe-code-format');
    await switcher.locator('[data-format="html"]').click();
    await expect(code).toContainText('--format=html');
    await expect(code).toContainText('atom-');

    await switcher.locator('[data-format="vue"]').click();
    await expect(code).toContainText('--format=vue');
    await expect(code).toContainText('<template>');

    await switcher.locator('[data-format="react"]').click();
    await expect(code).toContainText("from '@/components/ui/");
    await expect(page.getByTestId('recipe-code-copy')).toBeVisible();
  });

  test('Plan Playground 유효 편집 시 실시간 프리뷰 + 포맷 전환', async ({ page }) => {
    await page.goto('/ko/recipes?q=login', { waitUntil: 'domcontentloaded' });
    const input = page.getByTestId('plan-playground-input');
    await expect(input).toBeVisible();
    const preview = page.getByTestId('plan-playground-preview');
    await expect(preview).toBeVisible();
    await expect(preview).toContainText('AtomSystem');

    // Valid edit: the preview re-renders immediately with the new label.
    const original = await input.inputValue();
    await input.fill(original.replace('"AtomSystem"', '"Sprint3Preview"'));
    await expect(page.getByTestId('plan-playground-valid')).toBeVisible();
    await expect(preview).toContainText('Sprint3Preview');

    // Format switch regenerates the playground code in that format.
    const code = page.getByTestId('plan-playground-code');
    await expect(code).toContainText("from '@/components/ui/");
    const switcher = page.getByTestId('plan-playground-format');
    await switcher.locator('[data-format="html"]').click();
    await expect(code).toContainText('--format=html');
    await switcher.locator('[data-format="vue"]').click();
    await expect(code).toContainText('<template>');
    await expect(page.getByTestId('plan-playground-copy')).toBeVisible();

    // Invalid edit: errors show, no generated code, no stale preview claim.
    await input.fill('{"root":{"component":"not-a-component"}}');
    await expect(page.getByTestId('plan-playground-errors')).toBeVisible();
    await expect(page.getByTestId('plan-playground-code')).toHaveCount(0);
  });
});
