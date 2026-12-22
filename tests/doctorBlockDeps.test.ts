import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { applyDoctorFixes, runDoctorChecks } from '../lib/services/doctor';

const REPO = path.resolve(__dirname, '..');

/**
 * A consumer project after `atomsystem add pricing-table`: the block in
 * components/blocks plus its card/button/badge/section deps in components/ui,
 * exported from the barrel the block imports (`from '../ui'`).
 */
function blockProject(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-doctor-block-'));
  fs.mkdirSync(path.join(dir, 'components', 'blocks'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'components', 'ui'), { recursive: true });
  fs.copyFileSync(
    path.join(REPO, 'components', 'blocks', 'PricingPlanBlock.tsx'),
    path.join(dir, 'components', 'blocks', 'PricingPlanBlock.tsx'),
  );
  for (const file of ['Card.tsx', 'Button.tsx', 'Badge.tsx', 'Layout.tsx']) {
    fs.copyFileSync(path.join(REPO, 'components', 'ui', file), path.join(dir, 'components', 'ui', file));
  }
  // Support modules `add` copies alongside those components.
  for (const file of fs.readdirSync(path.join(REPO, 'components', 'ui'))) {
    if (file.endsWith('.ts') && file !== 'index.ts') {
      fs.copyFileSync(path.join(REPO, 'components', 'ui', file), path.join(dir, 'components', 'ui', file));
    }
  }
  // The block imports lucide-react; a complete install declares it.
  fs.writeFileSync(
    path.join(dir, 'package.json'),
    JSON.stringify({ name: 'app', dependencies: { react: '^19.0.0', 'lucide-react': '^1.0.0' } }),
  );
  fs.writeFileSync(
    path.join(dir, 'components', 'ui', 'index.ts'),
    "export * from './Card';\nexport * from './Button';\nexport * from './Badge';\nexport * from './Layout';\n",
  );
  return dir;
}

function depsCheck(dir: string) {
  return runDoctorChecks(dir).find((c) => c.id === 'component-deps')!;
}

describe('doctor component-deps covers installed blocks', () => {
  it('passes a complete block install', () => {
    const check = depsCheck(blockProject());
    expect(check.status).toBe('pass');
    expect(check.detail).toContain('블록 1종');
  });

  it('fails when a block dependency component file was deleted', () => {
    const dir = blockProject();
    fs.rmSync(path.join(dir, 'components', 'ui', 'Card.tsx'));
    const check = depsCheck(dir);
    expect(check.status).toBe('fail');
    expect(check.fixable).toBe(true);
    expect(check.detail).toContain('pricing-table');
    expect(check.detail).toContain('card');
  });

  it('fails when the barrel the block imports does not export a dep', () => {
    const dir = blockProject();
    // Card.tsx is on disk, but `import { Card } from '../ui'` still fails
    // because the barrel no longer re-exports it.
    fs.writeFileSync(
      path.join(dir, 'components', 'ui', 'index.ts'),
      "export * from './Button';\nexport * from './Badge';\nexport * from './Layout';\n",
    );
    const check = depsCheck(dir);
    expect(check.status).toBe('fail');
    expect(check.fixable).toBe(true);
    expect(check.detail).toContain('index.ts');
    expect(check.detail).toContain('card');
  });

  it('fails when the barrel file itself is missing', () => {
    const dir = blockProject();
    fs.rmSync(path.join(dir, 'components', 'ui', 'index.ts'));
    const check = depsCheck(dir);
    expect(check.status).toBe('fail');
    expect(check.detail).toContain('index.ts');
  });

  it('--fix reinstalls the missing dep and restores the barrel export', () => {
    const dir = blockProject();
    fs.rmSync(path.join(dir, 'components', 'ui', 'Card.tsx'));
    fs.writeFileSync(path.join(dir, 'components', 'ui', 'index.ts'), "export * from './Button';\n");
    const installed: string[] = [];
    const fixed = applyDoctorFixes(dir, [depsCheck(dir)], {
      pkgRoot: REPO,
      linkCss: () => ({ updatedFiles: [], alreadyLinkedFiles: [], foundCssFiles: [] }),
      writeMcpConfig: () => ({ path: path.join(dir, '.mcp.json'), created: true }),
      // Mirror installUiComponent: copy the component (keeping an existing
      // file) and ensure its barrel export line.
      installComponent: (cwd, id) => {
        installed.push(id);
        const file = { card: 'Card', button: 'Button', badge: 'Badge', section: 'Layout' }[id]!;
        const dest = path.join(cwd, 'components', 'ui', `${file}.tsx`);
        if (!fs.existsSync(dest)) {
          fs.copyFileSync(path.join(REPO, 'components', 'ui', `${file}.tsx`), dest);
        }
        const indexPath = path.join(cwd, 'components', 'ui', 'index.ts');
        const content = fs.existsSync(indexPath) ? fs.readFileSync(indexPath, 'utf-8') : '';
        if (!content.includes(`from './${file}'`)) {
          fs.writeFileSync(indexPath, `${content}export * from './${file}';\n`);
        }
      },
    });
    expect(installed).toContain('card');
    expect(fixed.join('\n')).toContain('card');
    expect(depsCheck(dir).status).toBe('pass');
  });

  it('reports a shape-wrong block path as unfixable instead of passing', () => {
    const dir = blockProject();
    fs.rmSync(path.join(dir, 'components', 'blocks', 'PricingPlanBlock.tsx'));
    fs.mkdirSync(path.join(dir, 'components', 'blocks', 'PricingPlanBlock.tsx'));
    const check = depsCheck(dir);
    expect(check.status).toBe('fail');
    expect(check.fixable).toBe(false);
    expect(check.detail).toContain('PricingPlanBlock.tsx');
  });
});
