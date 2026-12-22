import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { runDoctorChecks } from '../lib/services/doctor';

const REPO = path.resolve(__dirname, '..');

/**
 * A consumer project after `atomsystem add pricing-table`: the block
 * imports lucide-react, its card/button/badge/section deps are installed and
 * barrel-exported. `add` warns once about the undeclared package, but
 * doctor is the check users re-run later (after editing package.json,
 * copying components by hand, or in CI) — it used to pass this project
 * while the first build failed with "Cannot find module 'lucide-react'".
 */
function blockProject(packageJson: unknown | null): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-doctor-ext-pkg-'));
  fs.mkdirSync(path.join(dir, 'components', 'blocks'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'components', 'ui'), { recursive: true });
  fs.copyFileSync(
    path.join(REPO, 'components', 'blocks', 'PricingPlanBlock.tsx'),
    path.join(dir, 'components', 'blocks', 'PricingPlanBlock.tsx'),
  );
  for (const file of ['Card.tsx', 'Button.tsx', 'Badge.tsx', 'Layout.tsx']) {
    fs.copyFileSync(path.join(REPO, 'components', 'ui', file), path.join(dir, 'components', 'ui', file));
  }
  for (const file of fs.readdirSync(path.join(REPO, 'components', 'ui'))) {
    if (file.endsWith('.ts') && file !== 'index.ts') {
      fs.copyFileSync(path.join(REPO, 'components', 'ui', file), path.join(dir, 'components', 'ui', file));
    }
  }
  fs.writeFileSync(
    path.join(dir, 'components', 'ui', 'index.ts'),
    "export * from './Card';\nexport * from './Button';\nexport * from './Badge';\nexport * from './Layout';\n",
  );
  if (packageJson !== null) {
    fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify(packageJson));
  }
  return dir;
}

function depsCheck(dir: string) {
  return runDoctorChecks(dir).find((c) => c.id === 'component-deps')!;
}

describe('doctor component-deps covers external packages', () => {
  it('fails when an installed block imports a package package.json does not declare', () => {
    const dir = blockProject({ name: 'app', dependencies: { react: '^19.0.0' } });
    const check = depsCheck(dir);
    expect(check.status).toBe('fail');
    // Installing packages is the user's call (network, lockfile), so
    // --fix must not claim it can repair this on its own.
    expect(check.fixable).toBe(false);
    expect(check.detail).toContain('lucide-react');
    expect(check.detail).toContain('pricing-table');
    expect(check.hint).toContain('npm install lucide-react');
  });

  it('passes once the package is declared', () => {
    const dir = blockProject({
      name: 'app',
      dependencies: { react: '^19.0.0', 'lucide-react': '^1.0.0' },
    });
    expect(depsCheck(dir).status).toBe('pass');
  });

  it('passes when the package resolves from node_modules (hoisted workspace)', () => {
    const dir = blockProject({ name: 'app', dependencies: { react: '^19.0.0' } });
    fs.mkdirSync(path.join(dir, 'node_modules', 'lucide-react'), { recursive: true });
    fs.writeFileSync(
      path.join(dir, 'node_modules', 'lucide-react', 'package.json'),
      JSON.stringify({ name: 'lucide-react', version: '1.0.0' }),
    );
    expect(depsCheck(dir).status).toBe('pass');
  });

  it('fails without package.json instead of passing', () => {
    const check = depsCheck(blockProject(null));
    expect(check.status).toBe('fail');
    expect(check.detail).toContain('lucide-react');
  });

  it('does not demand packages for alias or commented-out imports', () => {
    const dir = blockProject({ name: 'app', dependencies: { react: '^19.0.0', 'lucide-react': '^1.0.0' } });
    const block = path.join(dir, 'components', 'blocks', 'PricingPlanBlock.tsx');
    fs.writeFileSync(block, `${fs.readFileSync(block, 'utf-8')}\n// import x from 'left-pad';\nimport { cn } from '@/lib/utils';\n`);
    expect(depsCheck(dir).status).toBe('pass');
  });
});
