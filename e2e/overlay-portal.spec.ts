import { test, expect } from '@playwright/test';

/**
 * Phase 3 overlay hardening: Modal/Sheet/Offcanvas render through a
 * portal into document.body (ancestor transform/overflow cannot break
 * fixed positioning), body scroll locks while open and restores on
 * Escape, and focus lands inside the dialog.
 */
test('modal portals to body, locks scroll, Escape closes and restores', async ({ page }) => {
  await page.goto('/ko/components');
  await page.getByRole('button', { name: '모달 열기' }).first().click();

  const overlay = page.locator('.atom-modal-overlay');
  await expect(overlay).toBeVisible();

  const state = await page.evaluate(() => {
    const el = document.querySelector('.atom-modal-overlay');
    return {
      parentIsBody: el?.parentElement === document.body,
      bodyOverflow: document.body.style.overflow,
      focusInsideDialog: !!document.activeElement?.closest('[role="dialog"]'),
    };
  });
  expect(state.parentIsBody).toBe(true);
  expect(state.bodyOverflow).toBe('hidden');
  expect(state.focusInsideDialog).toBe(true);

  await page.keyboard.press('Escape');
  await expect(overlay).toHaveCount(0);
  const restored = await page.evaluate(() => document.body.style.overflow);
  expect(restored).toBe('');
});

test('sheet and offcanvas also portal to body', async ({ page }) => {
  await page.goto('/ko/components');

  await page.getByRole('button', { name: '시트 열기' }).first().click();
  await expect(page.locator('.atom-sheet-overlay')).toBeVisible();
  expect(
    await page.evaluate(
      () => document.querySelector('.atom-sheet-overlay')?.parentElement === document.body,
    ),
  ).toBe(true);
  await page.keyboard.press('Escape');
  await expect(page.locator('.atom-sheet-overlay')).toHaveCount(0);

  await page.getByRole('button', { name: '서랍 열기' }).first().click();
  const dialog = page.getByRole('dialog').first();
  await expect(dialog).toBeVisible();
  expect(
    await page.evaluate(() => {
      const el = document.querySelector('[role="dialog"]');
      let node: Element | null = el;
      while (node && node.parentElement !== document.body) node = node.parentElement;
      return !!node;
    }),
  ).toBe(true);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
});
