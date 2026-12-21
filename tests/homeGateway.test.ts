import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const page = readFileSync(join(root, 'app/[locale]/page.tsx'), 'utf8');
const homeDir = join(root, 'components/home');
const home = readdirSync(homeDir)
  .filter((f) => f.endsWith('.tsx'))
  .map((f) => readFileSync(join(homeDir, f), 'utf8'))
  .join('\n');
const messages = ['ko', 'en', 'ja'].map((l) =>
  JSON.parse(readFileSync(join(root, `messages/${l}.json`), 'utf8')),
);

function keys(obj: unknown, prefix = ''): string[] {
  if (!obj || typeof obj !== 'object') return [prefix];
  return Object.entries(obj as Record<string, unknown>).flatMap(([k, v]) =>
    keys(v, prefix ? `${prefix}.${k}` : k),
  );
}

describe('Sprint 2 homepage — The Living Spec Sheet', () => {
  it('page is a thin server layer computing counts/version from registries', () => {
    expect(page).toContain('ATOM_VERSION');
    expect(page).toContain('manifest.components.length');
    expect(page).toContain('manifest.tokens.ids.length');
    expect(page).toContain('INITIAL_STUDIO_THEMES.length');
    expect(page).toContain('Object.keys(BLOCK_MAP).length');
    expect(page).toContain('RECIPES.length');
    // no hardcoded counts/version in the homepage surface
    expect(home).not.toMatch(/\b(43|46|47|48|82|84|147|156)\b/);
    expect(home).not.toContain('0.24');
    expect(home).not.toContain('0.25');
  });

  it('presents the five acts with mono section indexes', () => {
    for (const act of ['HeroAct', 'AuditAct', 'WorkbenchAct', 'GatewayAct', 'DirectoryAct']) {
      expect(home).toContain(act);
    }
    const ko = messages[0].home.spec;
    expect(ko.auditIndex).toContain('01 /');
    expect(ko.workIndex).toContain('02 /');
    expect(ko.gateIndex).toContain('03 /');
    expect(ko.dirIndex).toContain('04 /');
  });

  it('gateway flow: init --mcp -> studio -> recipe, with copyable commands', () => {
    expect(home).toContain('npx atomsystem init --mcp');
    expect(home).toContain('npx atomsystem studio');
    expect(home).toContain('npx atomsystem recipe login --apply');
    expect(home).toContain('localhost:4000');
    expect(home).not.toContain("'refactor'");
  });

  it('hero console is interactive (prompts + video tab), not a static video', () => {
    expect(home).toContain("t('home.spec.promptLogin')");
    expect(home).toContain("t('home.spec.promptTheme')");
    expect(home).toContain("t('home.spec.promptAudit')");
    expect(home).toContain('validate_plan');
    expect(home).toContain('data-testid="gateway-console"');
    expect(home).toContain('data-testid="token-xray-toggle"');
    expect(home).toContain('data-xray-label');
  });

  it('keeps locale copy in the i18n dictionary, not inline branches', () => {
    const branches = home.match(/locale ===/g) || [];
    // only the blockLocale narrowing remains
    expect(branches.length).toBe(2);
    expect(home).toContain('const blockLocale');
  });

  it('has identical home key sets across ko/en/ja', () => {
    const [ko, en, ja] = messages.map((m) => keys(m.home).sort());
    expect(en).toEqual(ko);
    expect(ja).toEqual(ko);
    expect(ko).toContain('spec.xray');
    expect(ko).toContain('blocks.copyAdd');
  });

  it('workbench shows the 7 real blocks with registry add ids + theme chips', () => {
    for (const id of ['metric-stats', 'realtime-chart', 'interactive-chat', 'pricing-table', 'file-explorer', 'card-list', 'interactive-slider']) {
      expect(home).toContain(`id: '${id}'`);
    }
    expect(home).toContain('npx atomsystem add ${active.id}');
    expect(home).toContain('data-block-preview={active.id}');
    expect(home).toContain('setActiveBlock(block.id)');
    expect(home).toContain('npx atomsystem theme --set=${activeThemeId}');
    // every chip id must be a registered theme (no dead --set commands)
    expect(home).not.toContain("id: 'toss'");
  });

  it('directory links all 8 core pages', () => {
    for (const href of ['/guide', '/components', '/themes', '/recipes', '/blocks', '/tokens', '/patterns', '/studio']) {
      expect(home).toContain(`href: '${href}'`);
    }
  });
});
