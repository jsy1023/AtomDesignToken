import { test, expect } from '@playwright/test';

test('Studio top toolbar layout is clean without redundant dropdown', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/ko/studio?tab=themes');

  // Verify studio title is visible and redundant menu dropdown is removed
  await expect(page.getByText('AtomSystem Studio')).toBeVisible();
  await expect(page.getByLabel('스튜디오 메뉴 선택')).toHaveCount(0);

  // Verify the status badge is visible
  const statusBadge = page.getByText('로컬 연결됨');
  await expect(statusBadge).toBeVisible();

  // Verify save button is visible on the right
  const saveBtn = page.getByRole('button', { name: '프로젝트에 즉시 반영하기' });
  await expect(saveBtn).toBeVisible();
});
