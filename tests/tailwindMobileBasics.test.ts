import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { BottomNav } from '../components/ui/BottomNav';

const root = process.cwd();
// CLI handlers live in src/commands/*.ts; src/cli.ts is only the router.
const cliSource = () => [fs.readFileSync(path.join(root,'src/cli.ts'),'utf8'), ...fs.readdirSync(path.join(root,'src/commands')).map((f)=>fs.readFileSync(path.join(root,'src/commands',f),'utf8'))].join('\n');
describe('tailwind + mobile basics', () => {
  it('documents Tailwind as optional in README and init output', () => {
    expect(fs.readFileSync(path.join(root,'README.md'),'utf8')).toContain('Tailwind CSS (optional)');
    expect(fs.readFileSync(path.join(root,'README.md'),'utf8')).toContain('components and blocks render with atom CSS only');
    expect(cliSource()).toContain('blocks render with atom CSS only');
    expect(cliSource()).not.toContain('blocks still use Tailwind');
    expect(fs.readFileSync(path.join(root,'README.md'),'utf8')).toContain('postcss.config.mjs');
    expect(fs.readFileSync(path.join(root,'README.md'),'utf8')).toContain('"@tailwindcss/postcss": {}');
    expect(cliSource()).toContain('postcss.config.mjs');
  });
  it('accepts Button ghost/outline variant aliases but not type IDs as variant', async () => {
    const { validateTemplate } = await import('../lib/services/atomManifest');
    const button = { id: 'button', name: 'Button', category: 'x', sourcePath: null, installed: true, sourceHash: null, props: ['variant', 'componentType'], variants: ['primary'], types: ['solid', 'ghost', 'outline'], statuses: [], slots: [], tokenBindings: {}, tokenRefs: [], figma: { componentSetName: 'Button', variantProperties: {} } } as any;
    const tpl = (variant: string) => ({ id: 't', name: 't', root: { component: 'button', props: { variant } } }) as any;
    expect(validateTemplate(tpl('ghost'), [button], [])).toEqual([]);
    expect(validateTemplate(tpl('outline'), [button], [])).toEqual([]);
    expect(validateTemplate(tpl('solid'), [button], []).join(' ')).toContain('unknown variant "solid"');
  });
  it('ships BottomNav with safe-area and touch targets, registered for add', () => {
    expect(BottomNav).toBeTruthy();
    const src = fs.readFileSync(path.join(root,'components/ui/BottomNav.tsx'),'utf8');
    expect(src).toContain('safe-area-inset-bottom');
    expect(src).toContain('minHeight: 44');
    expect(fs.readFileSync(path.join(root,'lib/services/componentDeps.ts'),'utf8')).toContain("'bottom-nav': 'BottomNav.tsx'");
    // Codex P1/P2 (PR #8): items use the shared Button atom (focus/status
    // styling) and the registered variants are actually implemented.
    expect(src).toContain("import { Button } from './Button'");
    expect(src).not.toContain('<button');
    for (const v of ['default', 'pills', 'segmented', 'tabs']) expect(src).toContain(v);
    expect(src).toContain('variant?: BottomNavVariant');
    // Registry-scoped token variables + tabs active underline (Codex P2).
    expect(src).toContain('data-variable={variant}');
    expect(src).toContain('--atom-bottom-nav-${variant}-');
    expect(src).toContain('borderBottom: variant === \'tabs\'');
    expect(src).not.toContain('boxShadow:');
    expect(fs.readFileSync(path.join(root,'lib/services/componentDeps.ts'),'utf8')).toContain("'bottom-nav': ['button']");
  });
});
