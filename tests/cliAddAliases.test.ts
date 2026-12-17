import { spawnSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { COMPONENT_ALIASES, COMPONENT_MAP, resolveAddName } from '../lib/services/componentDeps';

/**
 * `atomsystem add` used to reject names people actually type for
 * components that exist: PascalCase (`BottomNav`), file names
 * (`button.tsx`) and common synonyms (`dialog`, `dropdown`, `drawer`)
 * all failed with "Unknown item" and, for synonyms, no hint at the
 * registered name. `tag` even suggested the unrelated `nav`.
 */
describe('add name resolution', () => {
  it('resolves PascalCase, camelCase, file names and squashed kebab', () => {
    expect(resolveAddName('BottomNav')).toEqual({ name: 'bottom-nav', kind: 'normalized' });
    expect(resolveAddName('dropdownMenu')).toEqual({ name: 'dropdown-menu', kind: 'normalized' });
    expect(resolveAddName('button.tsx')).toEqual({ name: 'button', kind: 'normalized' });
    expect(resolveAddName('ui/button')).toEqual({ name: 'button', kind: 'normalized' });
    expect(resolveAddName('bottomnav')).toEqual({ name: 'bottom-nav', kind: 'normalized' });
    expect(resolveAddName('button')).toEqual({ name: 'button', kind: 'exact' });
  });

  it('resolves common synonyms to the registered component', () => {
    expect(resolveAddName('dialog')).toEqual({ name: 'modal', kind: 'alias' });
    expect(resolveAddName('dropdown')).toEqual({ name: 'dropdown-menu', kind: 'alias' });
    expect(resolveAddName('drawer')).toEqual({ name: 'offcanvas', kind: 'alias' });
    expect(resolveAddName('tag')).toEqual({ name: 'badge', kind: 'alias' });
    expect(resolveAddName('divider')).toEqual({ name: 'separator', kind: 'alias' });
    expect(resolveAddName('text-field')).toEqual({ name: 'input', kind: 'alias' });
    // SideMenu.tsx only re-exports Sidebar; it used to be a 44th
    // install-map entry while the manifest registered 43, so `list`
    // advertised sidemenu and composition plans rejected it.
    expect(resolveAddName('sidemenu')).toEqual({ name: 'sidebar', kind: 'alias' });
    expect(resolveAddName('SideMenu')).toEqual({ name: 'sidebar', kind: 'alias' });
    expect(resolveAddName('side-menu')).toEqual({ name: 'sidebar', kind: 'alias' });
  });

  it('install map and manifest register the same components (list count)', () => {
    const manifest = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'atom.manifest.json'), 'utf-8'));
    const manifestIds = manifest.components.map((c: { id: string }) => c.id).sort();
    expect(Object.keys(COMPONENT_MAP).sort()).toEqual(manifestIds);
  });

  it('every alias points at a registered component and shadows none', () => {
    for (const [alias, target] of Object.entries(COMPONENT_ALIASES)) {
      expect(COMPONENT_MAP[target], `${alias} -> ${target}`).toBeTruthy();
      expect(COMPONENT_MAP[alias], alias).toBeUndefined();
    }
  });

  it('genuinely unknown names stay unknown instead of guessing', () => {
    expect(resolveAddName('popover')).toBeNull();
    expect(resolveAddName('spinner')).toBeNull();
    expect(resolveAddName('not-a-thing')).toBeNull();
  });

  it('add dialog installs Modal and says so; add BottomNav installs BottomNav', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-add-alias-'));
    const cli = path.join(process.cwd(), 'src', 'cli.ts');
    const run = (args: string[]) =>
      spawnSync('npx', ['tsx', cli, ...args], { cwd: dir, encoding: 'utf-8' });
    try {
      const dialog = run(['add', 'dialog']);
      expect(dialog.status).toBe(0);
      expect(dialog.stdout).toContain('"dialog" is provided by "modal"');
      expect(fs.existsSync(path.join(dir, 'components/ui/Modal.tsx'))).toBe(true);

      const bottomNav = run(['add', 'BottomNav']);
      expect(bottomNav.status).toBe(0);
      expect(fs.existsSync(path.join(dir, 'components/ui/BottomNav.tsx'))).toBe(true);

      const unknown = run(['add', 'popover']);
      expect(unknown.status).toBe(2);
      expect(unknown.stderr).toContain('Unknown item: "popover"');
      expect(unknown.stderr).not.toContain('Did you mean "nav"');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
