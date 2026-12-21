import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';

const REPO = path.resolve(__dirname, '..');

function runPlan(plan: unknown, extra: string[] = []) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-slop-plan-'));
  const file = path.join(dir, 'plan.json');
  fs.writeFileSync(file, JSON.stringify(plan));
  return runCli(['src/cli.ts', 'plan', '--check', file, ...extra], {
    cwd: REPO,
    encoding: 'utf-8',
    timeout: 60_000,
  });
}

const cleanHomepage = {
  id: 'landing-saas',
  name: 'SaaS 홈페이지',
  root: {
    component: 'layout',
    children: [
      { component: 'layout', props: { as: 'main' }, children: [
        { component: 'heading', props: { as: 'h1', children: '토큰에서 화면까지' } },
        { component: 'text', props: { children: '월 9,900원부터 시작합니다.' } },
      ] },
      { component: 'footer', props: { brand: 'Atom' } },
    ],
  },
};

describe('plan --check Anti-Slop 연동', () => {
  it('clean landing plan passes with slop 0 in --json', () => {
    const r = runPlan(cleanHomepage, ['--json']);
    expect(r.status).toBe(0);
    const report = JSON.parse(r.stdout);
    expect(report.ok).toBe(true);
    expect(report.slopFindings).toEqual([]);
    expect(report.slop).toEqual({ homepage: true, errors: 0, warnings: 0 });
  });

  it('nested card is a slop error: exit 1 with rule/path/suggestion', () => {
    const plan = {
      id: 'dashboard',
      name: '대시보드',
      root: {
        component: 'layout',
        children: [
          { component: 'card', children: [{ component: 'card', props: { children: '안쪽' } }] },
        ],
      },
    };
    const r = runPlan(plan, ['--json']);
    expect(r.status).toBe(1);
    const report = JSON.parse(r.stdout);
    expect(report.ok).toBe(false);
    expect(report.errors).toEqual([]);
    const finding = report.slopFindings.find((f: { rule: string }) => f.rule === 'nested-card');
    expect(finding?.severity).toBe('error');
    expect(finding?.path).toContain('root');
    expect(finding?.suggestion.length).toBeGreaterThan(0);
  });

  it('landing plan without h1/footer fails heading-landmark (auto-detected)', () => {
    const plan = {
      id: 'landing-devtool',
      name: '개발자 도구 랜딩',
      root: {
        component: 'layout',
        children: [{ component: 'text', props: { children: '설치 안내' } }],
      },
    };
    const r = runPlan(plan);
    expect(r.status).toBe(1);
    expect(r.stdout + r.stderr).toContain('heading-landmark');
  });

  it('--homepage forces landmark rules on a custom-named plan; without it app plans pass', () => {
    const plan = {
      id: 'brand-page',
      name: '브랜드 소개',
      root: {
        component: 'layout',
        children: [{ component: 'text', props: { children: '소개' } }],
      },
    };
    expect(runPlan(plan).status).toBe(0);
    const r = runPlan(plan, ['--homepage', '--json']);
    expect(r.status).toBe(1);
    const report = JSON.parse(r.stdout);
    expect(report.slop.homepage).toBe(true);
    expect(report.slopFindings.some((f: { rule: string }) => f.rule === 'heading-landmark')).toBe(true);
  });

  it('cliche copy is a warning only: reported but exit 0', () => {
    const plan = {
      ...cleanHomepage,
      root: {
        component: 'layout',
        children: [
          { component: 'layout', props: { as: 'main' }, children: [
            { component: 'heading', props: { as: 'h1', children: '혁신적인 올인원 솔루션' } },
          ] },
          { component: 'footer', props: { brand: 'Atom' } },
        ],
      },
    };
    const r = runPlan(plan, ['--json']);
    expect(r.status).toBe(0);
    const report = JSON.parse(r.stdout);
    expect(report.ok).toBe(true);
    expect(report.slop.warnings).toBe(1);
    expect(report.slopFindings[0].rule).toBe('cliche-copy');
  });

  it('--homepage without --check is a usage error (exit 2)', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-slop-plan-'));
    const file = path.join(dir, 'plan.json');
    fs.writeFileSync(file, JSON.stringify(cleanHomepage));
    const r = runCli(['src/cli.ts', 'plan', '--code', file, '--homepage'], {
      cwd: REPO,
      encoding: 'utf-8',
      timeout: 60_000,
    });
    expect(r.status).toBe(2);
  });
});
