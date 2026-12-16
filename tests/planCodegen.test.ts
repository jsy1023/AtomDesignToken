import { spawnSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';
import type { AtomManifest } from '../lib/services/atomManifest';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8')) as AtomManifest;

describe('plan -> React codegen', () => {
  it('emits JSX with only registered components and token vars', () => {
    const template = JSON.parse(fs.readFileSync(path.join(REPO, 'templates/mobile-list.template.json'), 'utf-8'));
    const { plan, report } = validateCompositionRequest(template, manifest);
    expect(report.ok).toBe(true);
    const code = planToReactCode(plan!, manifest);
    expect(code).toContain("import { BottomNav } from '@/components/ui/BottomNav';");
    expect(code).toContain('<Tabs');
    expect(code).toContain("gap: 'var(--atom-space-4)'");
    expect(code).not.toMatch(/#[0-9a-fA-F]{6}\b/);
    expect(code).not.toMatch(/\d+px/);
    expect(code).toContain('export function MobileList()');
  });

  it('CLI plan --code prints JSX, invalid plan exits 1', () => {
    const ok = spawnSync('npx', ['tsx', 'src/cli.ts', 'plan', '--code', 'templates/dashboard.template.json'], { cwd: REPO, encoding: 'utf-8', timeout: 60_000 });
    expect(ok.status).toBe(0);
    expect(ok.stdout).toContain("from '@/components/ui/Button'");
    const badFile = path.join(REPO, 'tests/fixtures-bad-plan.json');
    fs.writeFileSync(badFile, JSON.stringify({ id: 'bad', name: 'Bad', root: { component: 'nope' } }));
    try {
      const bad = spawnSync('npx', ['tsx', 'src/cli.ts', 'plan', '--code', 'tests/fixtures-bad-plan.json'], { cwd: REPO, encoding: 'utf-8', timeout: 60_000 });
      expect(bad.status).toBe(1);
      expect(bad.stdout).not.toContain('import');
    } finally { fs.unlinkSync(badFile); }
  }, 60_000);
});

describe('plan --code output compiles', () => {
  it('all 3 templates generate JSX that typechecks against components/ui', () => {
    const dir = path.join(REPO, '.plan-code-check-test');
    fs.mkdirSync(dir, { recursive: true });
    try {
      for (const t of ['dashboard', 'mobile-list', 'mobile-detail-form']) {
        const template = JSON.parse(fs.readFileSync(path.join(REPO, `templates/${t}.template.json`), 'utf-8'));
        const { plan, report } = validateCompositionRequest(template, manifest);
        expect(report.ok).toBe(true);
        fs.writeFileSync(path.join(dir, `${t}.tsx`), planToReactCode(plan!, manifest));
      }
      fs.writeFileSync(path.join(dir, 'tsconfig.json'), JSON.stringify({
        compilerOptions: { target: 'ES2022', lib: ['dom', 'dom.iterable', 'esnext'], skipLibCheck: true, strict: true, noEmit: true, esModuleInterop: true, module: 'esnext', moduleResolution: 'bundler', jsx: 'react-jsx', baseUrl: '..', paths: { '@/*': ['./*'] } },
        include: ['*.tsx'],
      }));
      const tsc = spawnSync('npx', ['tsc', '-p', path.join(dir, 'tsconfig.json')], { cwd: REPO, encoding: 'utf-8', timeout: 120_000 });
      expect(tsc.stdout + tsc.stderr).toBe('');
      expect(tsc.status).toBe(0);
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  }, 180_000);
});
