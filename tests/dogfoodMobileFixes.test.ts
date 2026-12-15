import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { compileTokensToCss } from '../src/tokenCompiler';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/Tabs';
import { Sheet } from '../components/ui/Sheet';

const root = process.cwd();

describe('dogfood mobile fixes', () => {
  it('exports a Tabs root component matching the documented API', () => {
    expect(Tabs).toBeTruthy();
    expect(TabsList).toBeTruthy();
    expect(TabsTrigger).toBeTruthy();
    expect(TabsContent).toBeTruthy();
    const source = fs.readFileSync(path.join(root, 'components/ui/Tabs.tsx'), 'utf8');
    expect(source).toContain('defaultValue');
    expect(source).toContain('onValueChange');
  });

  it('ships a Sheet component registered in the manifest', () => {
    expect(Sheet).toBeTruthy();
    const manifest = JSON.parse(fs.readFileSync(path.join(root, 'atom.manifest.json'), 'utf8'));
    const sheet = manifest.components.find((c: any) => c.id === 'sheet');
    expect(sheet).toBeTruthy();
    expect(sheet.installed).toBe(true);
    expect(sheet.sourcePath).toContain('Sheet.tsx');
  });

  it('emits --radius aliases used by Tabs and NativeSelect', () => {
    const tokens = JSON.parse(fs.readFileSync(path.join(root, 'tokens/tokens.json'), 'utf8'));
    const css = compileTokensToCss(tokens);
    expect(css).toContain('--radius: var(--atom-radius-md);');
    expect(css).toContain('--radius-sm: var(--atom-radius-sm);');
  });
});
