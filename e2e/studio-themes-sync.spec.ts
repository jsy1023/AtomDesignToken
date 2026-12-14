import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

const STUDIO_URL = 'http://localhost:4000/studio/themes';

const PROJECT_FILES = [
  'tokens/tokens.json',
  'css/tokens.css',
  'css/atom-ui.css',
];

function backupFiles(rootDir: string): Map<string, string> {
  const backups = new Map<string, string>();
  for (const rel of PROJECT_FILES) {
    const abs = path.join(rootDir, rel);
    if (fs.existsSync(abs)) {
      backups.set(abs, fs.readFileSync(abs, 'utf-8'));
    }
  }
  return backups;
}

function restoreFiles(backups: Map<string, string>) {
  for (const [abs, content] of backups.entries()) {
    fs.writeFileSync(abs, content, 'utf-8');
  }
}

test.describe('Studio /studio/themes 테마 변경 실시간 반영 및 홈페이지 동기화 검증', () => {
  const rootDir = process.cwd();
  let fileBackups: Map<string, string>;

  test.beforeAll(() => {
    fileBackups = backupFiles(rootDir);
  });

  test.afterAll(() => {
    if (fileBackups) {
      restoreFiles(fileBackups);
    }
  });

  test('1. /studio/themes 에서 테마 선택·브랜드 컬러·곡률·모드 변경 시 현재 화면 DOM에 즉시 반영됨', async ({ page }) => {
    test.setTimeout(60000);
    await page.addInitScript(() => {
      window.localStorage.setItem('atom_locale', 'ko');
    });

    await page.goto(STUDIO_URL, { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: /테마 목록|Themes/i })).toBeVisible({ timeout: 20000 });

    // 1) 다크 테마 선택 (Midnight Black) -> data-theme="dark" 및 어두운 배경색 즉시 반영 확인
    const searchInput = page.getByPlaceholder(/테마 이름 검색|Search themes/i);
    await searchInput.fill('Midnight Black');

    const midnightBtn = page.locator('button').filter({ hasText: /Midnight Black|미드나잇 블랙/i }).first();
    await expect(midnightBtn).toBeVisible();
    await midnightBtn.click();

    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    const darkBg = await page.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue('--bg-primary').trim()
    );
    expect(darkBg.toLowerCase()).toMatch(/^#(0|1)/);

    // 2) 라이트 테마 선택 (Forest Eco) -> data-theme="light" 및 에메랄드 포인트 컬러(#10b981) 반영 확인
    await searchInput.fill('Forest Eco');
    const forestBtn = page.locator('button').filter({ hasText: /Forest Eco|포레스트 에코/i }).first();
    await expect(forestBtn).toBeVisible();
    await forestBtn.click();

    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    const forestAccent = await page.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue('--accent-primary').trim().toLowerCase()
    );
    expect(forestAccent).toBe('#10b981');

    // 3) 우측 워크벤치에서 인라인 브랜드 포인트 컬러(Violet #7c3aed) 클릭 -> 즉시 반영 확인
    const violetSwatchBtn = page.getByRole('button', { name: 'Violet' });
    await expect(violetSwatchBtn).toBeVisible();
    await violetSwatchBtn.click();

    const violetAccent = await page.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue('--accent-primary').trim().toLowerCase()
    );
    expect(violetAccent).toBe('#7c3aed');

    // 실제 버튼의 computed background-color 도 #7c3aed (rgb(124, 58, 237)) 인지 확인 (transition 완료 대기)
    const saveBtn = page.getByRole('button', { name: /프로젝트에 즉시 반영하기|Save to Project/i });
    await expect(saveBtn).toHaveCSS('background-color', 'rgb(124, 58, 237)');

    // 4) 모서리 곡률(16px) 클릭 -> --radius 즉시 반영 확인
    const radius16Btn = page.getByRole('button', { name: '16px', exact: true });
    await expect(radius16Btn).toBeVisible();
    await radius16Btn.click();

    const updatedRadius = await page.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue('--radius').trim()
    );
    expect(updatedRadius).toBe('16px');
  });

  test('2. /studio/themes 에서 테마 변경 후 프로젝트 저장 시 홈페이지(/)에도 반영됨', async ({ page }) => {
    test.setTimeout(90000);
    await page.addInitScript(() => {
      window.localStorage.clear();
      window.localStorage.setItem('atom_locale', 'ko');
    });

    await page.goto(STUDIO_URL, { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: /테마 목록|Themes/i })).toBeVisible({ timeout: 20000 });

    // Forest Eco 선택 후 Rose(#f43f5e) 브랜드 컬러 및 16px 곡률 적용
    const searchInput = page.getByPlaceholder(/테마 이름 검색|Search themes/i);
    await searchInput.fill('Forest Eco');
    const forestBtn = page.locator('button').filter({ hasText: /Forest Eco|포레스트 에코/i }).first();
    await forestBtn.click();

    await page.getByRole('button', { name: 'Rose' }).click();
    await page.getByRole('button', { name: '16px', exact: true }).click();

    // 워크벤치 내 '프로젝트 기본값으로 적용' 클릭 및 /api/studio/save 200 응답 대기
    const saveResponsePromise = page.waitForResponse(
      (res) => res.url().includes('/api/studio/save') && res.request().method() === 'POST'
    );
    await page.getByRole('button', { name: /프로젝트 기본값으로 적용|Set as Project Default/i }).click();
    const saveRes = await saveResponsePromise;
    expect(saveRes.status()).toBe(200);
    await expect(page.getByText(/배포 기본 테마|Project Default/i)).toBeVisible();

    // 홈페이지(/ko)로 이동하여 저장된 테마 토큰이 반영되었는지 검증 (Next dev CSS HMR 반영 대기 포함)
    await expect(async () => {
      await page.goto('/ko', { waitUntil: 'domcontentloaded' });
      const homeAccentBg = await page.evaluate(() => {
        const probe = document.createElement('div');
        probe.style.backgroundColor = 'var(--accent-primary)';
        document.body.appendChild(probe);
        const bg = getComputedStyle(probe).backgroundColor;
        probe.remove();
        return bg;
      });
      const homeRadius = await page.evaluate(() =>
        getComputedStyle(document.documentElement).getPropertyValue('--radius').trim().toLowerCase()
      );
      // Rose swatch (#f43f5e 또는 --atom-palette-rose-500: #ef4444)
      expect(['rgb(244, 63, 94)', 'rgb(239, 68, 68)']).toContain(homeAccentBg);
      expect(homeRadius).toBe('16px');
    }).toPass({ timeout: 25000, intervals: [1000, 2000] });
  });
});
