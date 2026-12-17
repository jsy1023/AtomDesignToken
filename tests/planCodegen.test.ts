import { spawnSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { atAliasStatus, missingInstalledComponents, planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';
import type { AtomManifest } from '../lib/services/atomManifest';

const REPO = path.resolve(__dirname, '..');

// Run the local tsc binary directly, never via npx: in the publish
// workflow setup-node writes always-auth to .npmrc and latest npm prints
// "Unknown user config" warnings plus `npm notice run` lines to stderr,
// which made the empty-output assertion fail even though tsc passed.
function runTsc(tsconfigPath: string) {
  return spawnSync(
    process.execPath,
    [path.join(REPO, 'node_modules/typescript/bin/tsc'), '-p', tsconfigPath],
    { cwd: REPO, encoding: 'utf-8', timeout: 120_000 },
  );
}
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

  it('warns with the exact add command when plan components are not installed', () => {
    // Minimal-preset init installs templates whose components are not all
    // installed; generated imports must not fail silently at compile time.
    const partial = structuredClone(manifest);
    for (const c of partial.components) if (c.id === 'checkbox' || c.id === 'container') c.installed = false;
    const template = JSON.parse(fs.readFileSync(path.join(REPO, 'templates/login.template.json'), 'utf-8'));
    // Validate against the real manifest (contentHash), then codegen
    // against the partial-install copy.
    const { plan, report } = validateCompositionRequest(template, manifest);
    expect(report.ok).toBe(true);
    expect(missingInstalledComponents(plan!, partial)).toEqual(['checkbox', 'container']);
    expect(planToReactCode(plan!, partial)).toContain('npx atomsystem add checkbox container');
    expect(missingInstalledComponents(plan!, manifest)).toEqual([]);
    expect(planToReactCode(plan!, manifest)).not.toContain('Not installed yet');
  });

  it('detects whether @/* resolves to the project root where components install', () => {
    // Fresh init creates no tsconfig; a src/ layout maps @ elsewhere.
    // Both made generated '@/components/ui/*' imports fail with TS2307.
    expect(atAliasStatus(null)).toBe('missing');
    expect(atAliasStatus('{"compilerOptions":{}}')).toBe('missing');
    expect(atAliasStatus('{"compilerOptions":{"paths":{"@/*":["./*"]}}}')).toBe('ok');
    expect(atAliasStatus('{"compilerOptions":{"baseUrl":".","paths":{"@/*":["./*"],}}}')).toBe('ok');
    expect(atAliasStatus('// comment\n{"compilerOptions":{"paths":{"@/*":["./src/*"]}}}')).toBe('wrong-target');
    expect(atAliasStatus('{"compilerOptions":{"baseUrl":"src","paths":{"@/*":["./*"]}}}')).toBe('wrong-target');
    expect(atAliasStatus('{"compilerOptions":{"baseUrl":"src","paths":{"@/*":["../*"]}}}')).toBe('ok');
  });

  it('warns in the generated header when the @ alias cannot resolve', () => {
    const template = JSON.parse(fs.readFileSync(path.join(REPO, 'templates/mobile-list.template.json'), 'utf-8'));
    const { plan, report } = validateCompositionRequest(template, manifest);
    expect(report.ok).toBe(true);
    expect(planToReactCode(plan!, manifest, { aliasStatus: 'missing' }))
      .toContain('"@/*": ["./*"]');
    expect(planToReactCode(plan!, manifest, { aliasStatus: 'wrong-target' }))
      .toContain('tsconfig path alias');
    expect(planToReactCode(plan!, manifest, { aliasStatus: 'ok' }))
      .not.toContain('tsconfig path alias');
    expect(planToReactCode(plan!, manifest)).not.toContain('tsconfig path alias');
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
      const tsc = runTsc(path.join(dir, 'tsconfig.json'));
      expect(tsc.stdout + tsc.stderr).toBe('');
      expect(tsc.status).toBe(0);
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  }, 180_000);

  it('every registered component with generic plan props generates compilable JSX', () => {
    // Manifest lists variant/type/size/status for every component, so a
    // plan author (AI) legitimately uses them anywhere. Codegen used to
    // emit them blindly (<Accordion size="md" />, <Button type="solid" />,
    // import { Radio } which does not exist) plus omit required props
    // (Accordion items, Modal isOpen, ...), so the output did not compile.
    const dir = path.join(REPO, '.plan-code-all-test');
    fs.mkdirSync(dir, { recursive: true });
    try {
      const plan = {
        id: 'all',
        root: {
          component: 'container',
          children: manifest.components.map((c) => ({
            component: c.id,
            props: { variant: c.variants[0], type: c.types[0], size: 'md', status: 'default', children: 'Label' },
          })),
        },
      } as never;
      const code = planToReactCode(plan, manifest);
      expect(code).toContain("import { RadioGroup } from '@/components/ui/Radio';");
      expect(code).not.toContain(' type="');
      fs.writeFileSync(path.join(dir, 'All.tsx'), code);
      fs.writeFileSync(path.join(dir, 'tsconfig.json'), JSON.stringify({
        compilerOptions: { target: 'ES2022', lib: ['dom', 'dom.iterable', 'esnext'], skipLibCheck: true, strict: true, noEmit: true, esModuleInterop: true, module: 'esnext', moduleResolution: 'bundler', jsx: 'react-jsx', types: ['node'], baseUrl: '..', paths: { '@/*': ['./*'] } },
        include: ['*.tsx'],
      }));
      const tsc = runTsc(path.join(dir, 'tsconfig.json'));
      expect(tsc.stdout + tsc.stderr).toBe('');
      expect(tsc.status).toBe(0);
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  }, 180_000);

  it('every registered component with generic plan props generates compilable JSX', () => {
    // Manifest lists variant/type/size/status for every component, so a
    // plan author (AI) legitimately uses them anywhere. Codegen used to
    // emit them blindly (<Accordion size="md" />, <Button type="solid" />,
    // import { Radio } which does not exist) plus omit required props
    // (Accordion items, Modal isOpen, ...), so the output did not compile.
    const dir = path.join(REPO, '.plan-code-all-test');
    fs.mkdirSync(dir, { recursive: true });
    try {
      const plan = {
        id: 'all',
        root: {
          component: 'container',
          children: manifest.components.map((c) => ({
            component: c.id,
            props: { variant: c.variants[0], type: c.types[0], size: 'md', status: 'default', children: 'Label' },
          })),
        },
      } as never;
      const code = planToReactCode(plan, manifest);
      expect(code).toContain("import { RadioGroup } from '@/components/ui/Radio';");
      expect(code).not.toContain(' type="');
      fs.writeFileSync(path.join(dir, 'All.tsx'), code);
      fs.writeFileSync(path.join(dir, 'tsconfig.json'), JSON.stringify({
        compilerOptions: { target: 'ES2022', lib: ['dom', 'dom.iterable', 'esnext'], skipLibCheck: true, strict: true, noEmit: true, esModuleInterop: true, module: 'esnext', moduleResolution: 'bundler', jsx: 'react-jsx', types: ['node'], baseUrl: '..', paths: { '@/*': ['./*'] } },
        include: ['*.tsx'],
      }));
      const tsc = runTsc(path.join(dir, 'tsconfig.json'));
      expect(tsc.stdout + tsc.stderr).toBe('');
      expect(tsc.status).toBe(0);
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  }, 180_000);
});
