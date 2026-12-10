import { test, expect } from '@playwright/test';
import { spawn, type ChildProcess } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';

test.use({
  launchOptions: {
    slowMo: 550,
  },
});

async function waitForServer(url: string, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`Timed out waiting for studio server at ${url}`);
}

test.describe('Local Studio Guided Onboarding Wizard (Detailed)', () => {
  let child: ChildProcess | null = null;
  let tmpDir: string;
  const port = 4123;

  test.beforeAll(async () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'atomsystem-onboarding-detail-'));

    // Seed a sample component with hardcoded color/raw button for "Import Existing Project" scan test
    const sampleDir = path.join(tmpDir, 'src', 'components');
    fs.mkdirSync(sampleDir, { recursive: true });
    fs.writeFileSync(
      path.join(sampleDir, 'SampleButton.tsx'),
      `import React from 'react';
export function SampleButton() {
  return (
    <button className="bg-[#ff5500] text-white px-4 py-2 rounded-[8px]">
      Submit Order
    </button>
  );
}
`,
      'utf-8'
    );

    const cliPath = path.resolve(process.cwd(), 'dist', 'cli.js');
    child = spawn(process.execPath, [cliPath, 'studio', '--onboarding', '--no-browser', `--port=${port}`], {
      cwd: tmpDir,
      stdio: 'ignore',
    });
    await waitForServer(`http://localhost:${port}/api/studio/registry`);
  });

  test.afterAll(async () => {
    if (child && !child.killed) {
      const exited = new Promise<void>((resolve) => child?.once('exit', () => resolve()));
      child.kill();
      await Promise.race([exited, new Promise((r) => setTimeout(r, 2000))]);
    }
    if (tmpDir && fs.existsSync(tmpDir)) {
      try {
        fs.rmSync(tmpDir, { recursive: true, force: true });
      } catch {
        // Windows may hold temp directory handle briefly
      }
    }
  });

  test('Flow A: New Project -> Tokens -> Components -> Themes -> Save & Launch Studio', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto(`http://localhost:${port}/?onboarding=1`);

    // Step 1: Project Source Selection
    await expect(page.getByText('AtomSystem Onboarding')).toBeVisible();
    await expect(page.getByRole('heading', { name: '어떤 방식으로 프로젝트를 시작할까요?' })).toBeVisible();

    const nextBtn = page.getByRole('button', { name: /다음 단계/ });
    await expect(nextBtn).toBeDisabled();

    // Enter project name & pick Emerald Eco preset
    const nameInput = page.getByPlaceholder('My AtomSystem App');
    await nameInput.fill('Atom Demo App');
    await page.getByRole('button', { name: 'Emerald Eco' }).click();
    await page.getByRole('button', { name: /새 프로젝트로 선택/ }).click();
    await expect(nextBtn).toBeEnabled();
    await nextBtn.click();

    // Step 2: Tokens (verify category tabs including Spacing)
    await expect(page.getByRole('heading', { name: /2단계: 디자인 토큰 만들기/ })).toBeVisible();
    await expect(page.getByText('시맨틱 상태 토큰')).toBeVisible();
    await page.getByRole('button', { name: '크기/간격' }).click();
    await page.getByRole('button', { name: '상태/색상' }).click();
    await page.getByRole('button', { name: /다음 단계/ }).click();

    // Step 3: Components (verify switching components beyond Button)
    await expect(page.getByRole('heading', { name: /3단계: 컴포넌트 만들기/ })).toBeVisible();
    await page.getByRole('button', { name: 'Card' }).click();
    await expect(page.getByRole('heading', { name: '카드 4 Types' })).toBeVisible();
    // Open "+ 새 컴포넌트 추가" modal and verify it opens cleanly, then close
    await page.getByRole('button', { name: /\+ 새 컴포넌트 추가/ }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();
    await page.getByRole('button', { name: /다음 단계/ }).click();

    // Step 4: Themes
    await expect(page.getByRole('heading', { name: /4단계: 테마 만들기 및 저장/ })).toBeVisible();
    const finishBtn = page.getByRole('button', { name: /저장하고 Studio 시작하기/ });
    await expect(finishBtn).toBeVisible();
    await page.waitForTimeout(400);

    // Save & Launch Studio -> transitions out of onboarding into normal Studio
    await finishBtn.click();
    await expect(page.getByText('AtomSystem Studio')).toBeVisible();

    // Verify SSOT files & selected preset/brand were actually written to tmpDir
    const tokensJsonPath = path.join(tmpDir, 'tokens', 'tokens.json');
    expect(fs.existsSync(tokensJsonPath)).toBe(true);
    expect(fs.existsSync(path.join(tmpDir, 'css', 'atom-ui.css'))).toBe(true);
    const savedTokens = JSON.parse(fs.readFileSync(tokensJsonPath, 'utf-8'));
    expect(savedTokens.theme?.activeThemeId).toBe('emerald-eco');
    expect(savedTokens.brand?.name).toBe('Atom Demo App');

    expect(errors).toEqual([]);
  });

  test('Flow B: Existing Project Scan -> Inspect Extracted Colors & Candidates -> Proceed to Tokens', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto(`http://localhost:${port}/?onboarding=1`);

    // Step 1: Choose Existing Project & Scan
    await page.getByRole('button', { name: /현재 프로젝트 스캔하기/ }).click();

    // Verify scan summary appears
    await expect(page.getByText('스캔된 파일')).toBeVisible();
    await expect(page.getByText('추출된 색상')).toBeVisible();
    await expect(page.getByText('감지된 컴포넌트 후보')).toBeVisible();

    // Open Detailed Importer modal and verify header close & footer apply buttons are not clipped
    await page.getByRole('button', { name: /상세 분석 모달 열기/ }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('button', { name: '닫기' })).toBeInViewport();
    const applyBtn = dialog.getByRole('button', { name: /토큰화 & 적용/ });
    await applyBtn.scrollIntoViewIfNeeded();
    await expect(applyBtn).toBeInViewport();
    await applyBtn.click();

    // Wait for apply result or modal close, then close if still open
    await page.waitForTimeout(600);
    if (await dialog.isVisible()) {
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
    }

    // Verify SampleButton.tsx in tmpDir was actually tokenized (no raw #ff5500)
    const sampleBtnContent = fs.readFileSync(
      path.join(tmpDir, 'src', 'components', 'SampleButton.tsx'),
      'utf-8'
    );
    expect(sampleBtnContent).not.toContain('bg-[#ff5500]');

    // Proceed to Step 2
    await page.getByRole('button', { name: /다음 단계/ }).click();
    await expect(page.getByRole('heading', { name: /2단계: 디자인 토큰 만들기/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /추출된 색상\/토큰 반영/ })).toBeVisible();

    expect(errors).toEqual([]);
  });
});
