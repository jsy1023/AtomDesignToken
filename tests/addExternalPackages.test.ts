import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const REPO = process.cwd();
const TSX = path.join(REPO, 'node_modules/.bin/tsx');
const CLI = path.join(REPO, 'src/cli.ts');

function run(args: string[], cwd: string) {
  const result = spawnSync(TSX, [CLI, ...args], { cwd, encoding: 'utf-8' });
  if (result.status !== 0) {
    throw new Error(`${args.join(' ')} failed (${result.status})\n${result.stdout}\n${result.stderr}`);
  }
  return result;
}

describe('add warns about undeclared external packages', () => {
  it('names the install command for block imports missing from package.json', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-add-ext-pkg-'));
    try {
      fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: 'app', dependencies: { react: '^19.0.0' } }));
      run(['init', '--no-browser', '--no-tailwind', '--preset=minimal'], dir);
      // Packaged blocks import lucide-react (not next-intl: block copy
      // follows the locale prop / <html lang>), and it is not declared
      // above, so `add` must say so instead of reporting success and
      // leaving a build-time "Cannot find module".
      const add = run(['add', 'pricing-table'], dir);
      expect(add.stdout).toContain('npm install lucide-react');
      expect(add.stdout).not.toContain('next-intl');
      expect(fs.readFileSync(path.join(dir, 'components/blocks/PricingPlanBlock.tsx'), 'utf-8'))
        .not.toContain('next-intl');
      // A component with no external imports stays quiet.
      const button = run(['add', 'button'], dir);
      expect(button.stdout).not.toContain('npm install');
      // Once declared, the same kind of import no longer warns.
      fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({
        name: 'app',
        dependencies: { react: '^19.0.0', 'lucide-react': '^1.0.0' },
      }));
      const toast = run(['add', 'toast'], dir);
      expect(toast.stdout).not.toContain('npm install');
      // ThemeSwitcher imports repo-internal ../../lib modules, which `add`
      // rewrites to the public 'atomsystem' package. Running via npx does
      // not install that package, so `add` must name it too (lucide-react
      // is declared above, so only atomsystem is missing).
      const themeSwitcher = run(['add', 'theme-switcher'], dir);
      expect(fs.readFileSync(path.join(dir, 'components/ui/ThemeSwitcher.tsx'), 'utf-8'))
        .toContain("from 'atomsystem'");
      expect(themeSwitcher.stdout).toContain('npm install atomsystem');
      // Once atomsystem is declared, re-adding stays quiet.
      fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({
        name: 'app',
        dependencies: { react: '^19.0.0', 'lucide-react': '^1.0.0', atomsystem: '^0.19.0' },
      }));
      const again = run(['add', 'theme-switcher'], dir);
      expect(again.stdout).not.toContain('npm install');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
