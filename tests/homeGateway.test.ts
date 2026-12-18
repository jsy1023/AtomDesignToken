import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const page = readFileSync(join(root, 'app/[locale]/page.tsx'), 'utf8');
const messages = ['ko', 'en', 'ja'].map((l) =>
  JSON.parse(readFileSync(join(root, `messages/${l}.json`), 'utf8')),
);

function keys(obj: unknown, prefix = ''): string[] {
  if (!obj || typeof obj !== 'object') return [prefix];
  return Object.entries(obj as Record<string, unknown>).flatMap(([k, v]) =>
    keys(v, prefix ? `${prefix}.${k}` : k),
  );
}

describe('Phase 2 homepage gateway story', () => {
  it('presents init --mcp -> studio -> recipe/MCP as the 3-step workflow', () => {
    expect(page).toContain('npx atomsystem init --mcp');
    expect(page).toContain('npx atomsystem studio');
    expect(page).toContain('npx atomsystem recipe login --apply');
    expect(page).toContain("t('home.workflow.initTab')");
    expect(page).toContain("t('home.workflow.studioTab')");
    expect(page).toContain("t('home.workflow.assembleTab')");
    expect(page).not.toContain("'refactor'");
  });

  it('keeps locale copy in the i18n dictionary, not inline branches', () => {
    const branches = page.match(/locale ===/g) || [];
    // only the blockLocale narrowing remains
    expect(branches.length).toBe(2);
    expect(page).toContain('const blockLocale');
  });

  it('has identical home key sets across ko/en/ja', () => {
    const [ko, en, ja] = messages.map((m) => keys(m.home).sort());
    expect(en).toEqual(ko);
    expect(ja).toEqual(ko);
    expect(ko).toContain('workflow.initComment');
    expect(ko).toContain('blocks.copyAdd');
  });

  it('shows the 7 blocks as a tab showcase with add-command copy', () => {
    for (const id of ['realtime-chart', 'metric-stats', 'interactive-chat', 'card-list', 'pricing-plan', 'file-explorer', 'slider-showcase']) {
      expect(page).toContain(`id: '${id}'`);
    }
    expect(page).toContain('npx atomsystem add ${active.id}');
    expect(page).toContain('data-block-preview={active.id}');
    expect(page).toContain('setActiveBlock(block.id)');
  });
});
