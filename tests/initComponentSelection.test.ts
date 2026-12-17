import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import {
  INIT_CATALOG, INIT_PRESETS, catalogByCategory, parseInitSelectionFlags,
  previewSelection, resolveInitSelection, searchCatalog, shouldOpenStudioOnInit,
} from '../lib/services/initComponentSelection';
import { COMPONENT_MAP } from '../lib/services/componentDeps';

describe('init component selection', () => {
  it('catalog covers every installable component with category + description', () => {
    expect(INIT_CATALOG.map((e) => e.id).sort()).toEqual(Object.keys(COMPONENT_MAP).sort());
    for (const e of INIT_CATALOG) {
      expect(e.category).toBeTruthy();
      expect(e.description.length).toBeGreaterThan(1);
    }
    const groups = catalogByCategory();
    expect(groups.length).toBeGreaterThanOrEqual(5);
    expect(groups.reduce((n, g) => n + g.entries.length, 0)).toBe(INIT_CATALOG.length);
  });

  it('presets are sensible subsets; all = everything, none = empty', () => {
    const byId = Object.fromEntries(INIT_PRESETS.map((p) => [p.id, p.components]));
    expect(byId.minimal).toContain('button');
    expect(byId.mobile).toContain('bottom-nav');
    expect(byId.dashboard).toContain('sidebar');
    expect(byId.all.sort()).toEqual(Object.keys(COMPONENT_MAP).sort());
    expect(byId.none).toEqual([]);
    for (const p of INIT_PRESETS) for (const id of p.components) expect(COMPONENT_MAP[id]).toBeTruthy();
  });

  it('preview expands dependencies and counts by category', () => {
    const preview = previewSelection(['sheet']);
    expect(preview.selected).toEqual(['sheet']);
    expect(preview.addedDeps).toContain('button');
    expect(preview.installOrder.indexOf('button')).toBeLessThan(preview.installOrder.indexOf('sheet'));
    expect(Object.values(preview.byCategory).reduce((a, b) => a + b, 0)).toBe(preview.installOrder.length);
  });

  it('search matches id, name, description, category', () => {
    expect(searchCatalog('button').map((e) => e.id)).toContain('button');
    expect(searchCatalog('차트').map((e) => e.id)).toContain('chart');
    expect(searchCatalog('navigation').length).toBeGreaterThan(3);
    expect(searchCatalog('없는것xyz')).toEqual([]);
    expect(searchCatalog('')).toHaveLength(INIT_CATALOG.length);
  });

  it('parses --preset / --components flags and reports unknowns', () => {
    expect(parseInitSelectionFlags(['--preset=mobile']).preset).toBe('mobile');
    expect(parseInitSelectionFlags(['--preset', 'dashboard']).preset).toBe('dashboard');
    const parsed = parseInitSelectionFlags(['--components=button, Input ,nope']);
    expect(parsed.components).toEqual(['button', 'input']);
    expect(parsed.unknown).toEqual(['nope']);
    expect(parseInitSelectionFlags(['--preset=weird']).error).toContain('Unknown preset');
    // Same aliases as add/plans, not unknown: dialog/sidemenu/BottomNav.
    const aliased = parseInitSelectionFlags(['--components=dialog,sidemenu,BottomNav,popover']);
    expect(aliased.components).toEqual(['modal', 'sidebar', 'bottom-nav']);
    expect(aliased.unknown).toEqual(['popover']);
  });

  it('resolution priority: components > preset > interactive > none (backward compat)', () => {
    expect(resolveInitSelection({ components: ['card'], preset: 'all', unknown: [] })).toEqual(['card']);
    expect(resolveInitSelection({ preset: 'minimal', unknown: [] })).toContain('button');
    expect(resolveInitSelection({ unknown: [] }, ['tabs'])).toEqual(['tabs']);
    expect(resolveInitSelection({ unknown: [] })).toEqual([]);
  });

  it('init --preset=minimal installs chosen components; plain init installs none extra', () => {
    const cli = path.join(process.cwd(), 'node_modules/.bin/tsx');
    const entry = path.join(process.cwd(), 'src/cli.ts');
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-init-preset-'));
    const out = execFileSync(cli, [entry, 'init', '--no-browser', '--no-tailwind', '--preset=minimal'], { cwd: dir, encoding: 'utf-8' });
    expect(out).toContain('컴포넌트 5개 선택');
    for (const f of ['Button.tsx', 'Input.tsx', 'Card.tsx', 'index.ts']) {
      expect(fs.existsSync(path.join(dir, 'components/ui', f))).toBe(true);
    }
    const dir2 = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-init-plain-'));
    execFileSync(cli, [entry, 'init', '--no-browser', '--no-tailwind'], { cwd: dir2, encoding: 'utf-8' });
    expect(fs.existsSync(path.join(dir2, 'components/ui/Button.tsx'))).toBe(false);
  }, 60000);

  it('studio opens only for interactive terminals without opt-out', () => {
    expect(shouldOpenStudioOnInit([], true, true)).toBe(true);
    expect(shouldOpenStudioOnInit([], false, true)).toBe(false);
    expect(shouldOpenStudioOnInit([], true, false)).toBe(false);
    expect(shouldOpenStudioOnInit([], undefined, undefined)).toBe(false);
    expect(shouldOpenStudioOnInit(['--no-browser'], true, true)).toBe(false);
    expect(shouldOpenStudioOnInit(['--yes'], true, true)).toBe(false);
  });

  it('plain init in a non-interactive run exits instead of hanging on the studio server', () => {
    const cli = path.join(process.cwd(), 'node_modules/.bin/tsx');
    const entry = path.join(process.cwd(), 'src/cli.ts');
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-init-noninteractive-'));
    // No --no-browser: piped stdio is not a TTY, so init must finish
    // and return (timeout kills it if the studio server starts).
    const out = execFileSync(cli, [entry, 'init', '--no-tailwind'], {
      cwd: dir, encoding: 'utf-8', timeout: 60000,
    });
    expect(out).toContain('AtomSystem base files initialized');
    expect(out).not.toContain('Opening AtomSystem Onboarding Wizard');
  }, 90000);

  it('onboarding step 3 is a side-menu layout, not a flat chip strip', () => {
    const src = fs.readFileSync('components/studio/onboarding/StudioOnboardingWizard.tsx', 'utf-8');
    expect(src).toContain('Side-menu selection');
    expect(src).toContain('catalogByCategory');
    expect(src).toContain('/api/studio/install-components');
    expect(src).not.toContain('overflow-x-auto studio-scrollbar');
  });
});
