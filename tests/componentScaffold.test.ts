import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  ensureUiBarrelExport,
  generateComponentTsx,
  toKebabCase,
  toPascalCase,
  validateSubmissionSpec,
} from '../lib/services/componentScaffold';

const tempDirs: string[] = [];

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

describe('componentScaffold', () => {
  it('converts between kebab-case and PascalCase cleanly', () => {
    expect(toPascalCase('rating-chip')).toBe('RatingChip');
    expect(toKebabCase('ThemeSwitcher.tsx')).toBe('theme-switcher');
    // Derived ids must be submittable: repeated/edge hyphens collapse.
    expect(toKebabCase('Foo--Bar.tsx')).toBe('foo-bar');
    expect(toKebabCase('Foo-.tsx')).toBe('foo');
  });

  it('rejects invalid component specs and accepts valid 3-tier specs', () => {
    const invalid = validateSubmissionSpec({ id: 'Bad_ID', category: 'Unknown' });
    expect(invalid.valid).toBe(false);
    if (!invalid.valid) {
      expect(invalid.errors.length).toBeGreaterThanOrEqual(4);
    }

    const valid = validateSubmissionSpec({
      id: 'status-pill',
      name: 'Status Pill',
      category: 'Feedback',
      description: 'Compact semantic status pill',
      types: [
        { id: 'soft', name: 'Soft', whenToUse: 'Inline status labels' },
        { id: 'outlined', name: 'Outlined', whenToUse: 'High-contrast borders' },
      ],
      variables: [
        {
          id: 'primary',
          name: 'Primary',
          tokenBindings: {
            background: '--atom-color-primary-subtle',
            textColor: '--atom-color-primary',
          },
        },
      ],
    });

    expect(valid.valid).toBe(true);
    if (valid.valid) {
      const tsx = generateComponentTsx(valid.spec);
      expect(tsx).toContain('export const StatusPill =');
      expect(tsx).not.toContain('@/lib/');
      expect(tsx).toContain('--atom-status-pill-');
    }
  });

  it('generates atom CSS classes only, so no-Tailwind projects render styled', () => {
    const valid = validateSubmissionSpec({
      id: 'status-pill',
      name: 'Status Pill',
      category: 'Feedback',
      description: 'Compact semantic status pill',
      types: [{ id: 'soft', name: 'Soft', whenToUse: 'Inline status labels' }],
      variables: [
        {
          id: 'primary',
          name: 'Primary',
          tokenBindings: { background: '--atom-color-primary-subtle' },
        },
      ],
    });
    expect(valid.valid).toBe(true);
    if (!valid.valid) return;
    const tsx = generateComponentTsx(valid.spec);
    // Bare Tailwind utilities are undefined in the default no-Tailwind mode.
    expect(tsx).not.toMatch(
      /(?<![-\w])(?:text-(?:xs|sm|base)|px-[\d.]+|py-[\d.]+|gap-[\d.]+|inline-flex|items-center|font-(?:medium|semibold)|transition-all|shrink-0|min-w-0|flex-1|leading-tight|opacity-85|mt-0\.5)(?![-\w])/
    );
    // Every atom-u utility the scaffold emits must exist in the shipped CSS,
    // otherwise the generated component is silently unstyled after submit.
    const css = fs.readFileSync(path.join(process.cwd(), 'css/atom-ui.css'), 'utf-8');
    const used = new Set(tsx.match(/atom-u-[a-z0-9-]+/g) ?? []);
    expect(used.size).toBeGreaterThan(0);
    for (const cls of used) {
      expect(css, `${cls} missing from css/atom-ui.css`).toMatch(
        new RegExp(`\\.${cls}(?=[\\s{,:])`)
      );
    }
  });

  it('updates components/ui/index.ts barrel exports idempotently', () => {
    const uiDir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-barrel-'));
    tempDirs.push(uiDir);

    expect(ensureUiBarrelExport(uiDir, 'StatusPill')).toBe(true);
    expect(ensureUiBarrelExport(uiDir, 'StatusPill')).toBe(false);
    expect(ensureUiBarrelExport(uiDir, 'RatingChip')).toBe(true);

    const content = fs.readFileSync(path.join(uiDir, 'index.ts'), 'utf-8');
    expect(content.match(/StatusPill/g)?.length).toBe(1);
    expect(content).toContain("export * from './RatingChip';");
  });

  it('does not count a commented-out or quoted barrel export as present', () => {
    // A designer who commented the export out (or a barrel that merely
    // mentions it in a string) got a success report from add/doctor
    // --fix while blocks importing from ../ui still failed to build.
    for (const seed of [
      "// export * from './Button';\n",
      "/* export * from './Button'; */\n",
      'const note = "export * from \'./Button\';";\n',
    ]) {
      const uiDir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-barrel-'));
      tempDirs.push(uiDir);
      fs.writeFileSync(path.join(uiDir, 'index.ts'), seed);
      expect(ensureUiBarrelExport(uiDir, 'Button')).toBe(true);
      const lines = fs.readFileSync(path.join(uiDir, 'index.ts'), 'utf-8').trim().split('\n');
      expect(lines[lines.length - 1]).toBe("export * from './Button';");
      expect(ensureUiBarrelExport(uiDir, 'Button')).toBe(false);
    }
  });

  it('keeps an existing named or extensioned barrel export without duplicating it', () => {
    for (const seed of [
      "export { Button } from './Button';\n",
      "export * from './Button.tsx';\n",
    ]) {
      const uiDir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-barrel-'));
      tempDirs.push(uiDir);
      fs.writeFileSync(path.join(uiDir, 'index.ts'), seed);
      expect(ensureUiBarrelExport(uiDir, 'Button')).toBe(false);
      expect(fs.readFileSync(path.join(uiDir, 'index.ts'), 'utf-8')).toBe(seed);
    }
  });
});
