import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { execCli } from './helpers/runCli';

/**
 * Existing projects (shadcn-style) keep components/ui/button.tsx in
 * lowercase. `add button` only checked for the exact packaged name
 * Button.tsx, so on a case-sensitive filesystem it created a second
 * file differing only by case — a pair git cannot check out on
 * macOS/Windows — and reported "installed" while the user's own
 * button.tsx stayed in place. The case-variant file is the user's
 * existing component: keep it (or overwrite it in place with
 * --force), never create the duplicate.
 */
const tempDirs: string[] = [];

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true });
  }
});

function fixtureWithLowercaseButton(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-add-case-'));
  tempDirs.push(dir);
  const uiDir = path.join(dir, 'components', 'ui');
  fs.mkdirSync(uiDir, { recursive: true });
  fs.writeFileSync(path.join(uiDir, 'button.tsx'), 'export const Button = () => "MY OWN BUTTON";\n');
  return dir;
}

describe('CLI add respects a case-variant existing component file', () => {
  it('keeps components/ui/button.tsx instead of creating Button.tsx beside it', () => {
    const dir = fixtureWithLowercaseButton();
    const cli = path.resolve(process.cwd(), 'src', 'cli.ts');

    const out = execCli([cli, 'add', 'button', '--json'], {
      cwd: dir,
      encoding: 'utf-8',
      timeout: 60_000,
    });
    const result = JSON.parse(out);

    const uiFiles = fs.readdirSync(path.join(dir, 'components', 'ui'));
    expect(uiFiles).toContain('button.tsx');
    expect(uiFiles).not.toContain('Button.tsx');
    expect(fs.readFileSync(path.join(dir, 'components', 'ui', 'button.tsx'), 'utf-8')).toContain('MY OWN BUTTON');
    expect(result.items[0].status).toBe('kept');
    expect(result.items[0].file).toBe('components/ui/button.tsx');
    expect(result.items[0].warnings.join('\n')).toContain('button.tsx');
    const barrel = fs.readFileSync(path.join(dir, 'components', 'ui', 'index.ts'), 'utf-8');
    expect(barrel).toContain("export * from './button';");
    expect(barrel).not.toContain("export * from './Button';");
    // The manifest must agree the component is installed, or plan
    // codegen keeps warning "not installed yet" after add said kept.
    const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'atom.manifest.json'), 'utf-8'));
    const button = manifest.components.find((c: { id: string }) => c.id === 'button');
    expect(button.installed).toBe(true);
    expect(button.sourceHash).toBeTruthy();
  });

  it('--force overwrites the case-variant file in place, still without a duplicate', () => {
    const dir = fixtureWithLowercaseButton();
    const cli = path.resolve(process.cwd(), 'src', 'cli.ts');

    const out = execCli([cli, 'add', 'button', '--force', '--json'], {
      cwd: dir,
      encoding: 'utf-8',
      timeout: 60_000,
    });
    const result = JSON.parse(out);

    const uiFiles = fs.readdirSync(path.join(dir, 'components', 'ui'));
    expect(uiFiles).toContain('button.tsx');
    expect(uiFiles).not.toContain('Button.tsx');
    expect(fs.readFileSync(path.join(dir, 'components', 'ui', 'button.tsx'), 'utf-8')).not.toContain('MY OWN BUTTON');
    expect(result.items[0].status).toBe('installed');
    expect(result.items[0].file).toBe('components/ui/button.tsx');
  });
});
