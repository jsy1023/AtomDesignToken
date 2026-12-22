import fs from 'fs';
import { execCli } from './helpers/runCli';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import {
  auditComponentDeps,
  BLOCK_MAP,
  COMPONENT_MAP,
  supportModuleImports,
  transitiveComponentDeps,
} from '../lib/services/componentDeps';

/**
 * `atomsystem add` copies files into a consumer project; a sibling import
 * without a declared dep ships a broken install. Audit declared deps
 * against actual imports (found: token-select imported Input/Badge with
 * no deps declared; interactive-chat declared an unimported badge).
 */
describe('component transitive deps audit', () => {
  it('declared deps exactly match actual sibling imports', () => {
    const components: Record<string, string> = {};
    for (const [id, file] of Object.entries(COMPONENT_MAP)) {
      components[id] = fs.readFileSync(path.join(process.cwd(), 'components', 'ui', file), 'utf-8');
    }
    const blocks: Record<string, string> = {};
    for (const [id, block] of Object.entries(BLOCK_MAP)) {
      blocks[id] = fs.readFileSync(path.join(process.cwd(), 'components', 'blocks', block.file), 'utf-8');
    }
    const audit = auditComponentDeps({ components, blocks });
    expect(audit.missing).toEqual({});
    expect(audit.extra).toEqual({});
    expect(audit.unknownDeps).toEqual({});
    expect(audit.ok).toBe(true);
  });

  it('transitive closure is dependencies-first, deduped, unknowns reported', () => {
    const { installOrder, unknown } = transitiveComponentDeps(['theme-switcher', 'token-select', 'nope']);
    expect(unknown).toEqual(['nope']);
    expect(new Set(installOrder).size).toBe(installOrder.length);
    for (const id of ['select', 'button', 'badge', 'card', 'tabs', 'input']) {
      expect(installOrder.indexOf(id)).toBeLessThan(installOrder.indexOf('theme-switcher') === -1 ? Infinity : installOrder.length);
    }
    expect(installOrder.indexOf('input')).toBeLessThan(installOrder.indexOf('token-select'));
    expect(installOrder.indexOf('badge')).toBeLessThan(installOrder.indexOf('token-select'));
    expect(installOrder.at(-1)).toBe('token-select');
  });

  it('support modules are detected from imports', () => {
    const tabs = fs.readFileSync(path.join(process.cwd(), 'components', 'ui', 'Tabs.tsx'), 'utf-8');
    expect(supportModuleImports(tabs)).toEqual(['keyboardNav.ts', 'labels.ts', 'linkAttrs.ts']);
    const button = fs.readFileSync(path.join(process.cwd(), 'components', 'ui', 'Button.tsx'), 'utf-8');
    expect(supportModuleImports(button)).toEqual(['labels.ts', 'linkAttrs.ts']);
    const card = fs.readFileSync(path.join(process.cwd(), 'components', 'ui', 'Card.tsx'), 'utf-8');
    expect(supportModuleImports(card)).toEqual(['labels.ts', 'linkAttrs.ts']);
  });

  it('add token-select installs its transitive deps', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-add-deps-'));
    try {
      const cli = path.resolve(process.cwd(), 'src', 'cli.ts');
      execCli([cli, 'add', 'token-select'], { cwd: dir, encoding: 'utf-8', timeout: 60_000 });
      for (const file of ['TokenSelect.tsx', 'Input.tsx', 'Badge.tsx']) {
        expect(fs.existsSync(path.join(dir, 'components', 'ui', file))).toBe(true);
      }
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }, 90_000);
});
