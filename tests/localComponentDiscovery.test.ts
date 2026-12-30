import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  buildAtomManifest,
  checkManifestDrift,
  verifyAtomManifestChecksum,
  writeAtomManifest,
} from '../lib/services/atomManifest';
import {
  loadProjectRegistry,
  saveProjectRegistry,
} from '../lib/services/studioRegistryServer';
import { planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

const roots: string[] = [];
function fixture(): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-local-discovery-'));
  roots.push(root);
  return root;
}
afterEach(() => {
  for (const root of roots.splice(0)) fs.rmSync(root, { recursive: true, force: true });
});

function write(root: string, rel: string, content: string) {
  const file = path.join(root, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content, 'utf-8');
}

/** logsaver-shaped consumer: src/components/** composing package components. */
function consumerFixture(): string {
  const root = fixture();
  write(
    root,
    'src/components/shell/SidebarSearch.tsx',
    [
      "import React from 'react';",
      'export interface SidebarSearchProps { placeholder?: string }',
      'export const SidebarSearch = React.forwardRef<HTMLInputElement, SidebarSearchProps>(',
      '  function SidebarSearch(props, ref) { return null; }',
      ');',
    ].join('\n')
  );
  write(
    root,
    'src/components/shell/LogsaverShell.tsx',
    [
      "import { Navbar, Sidebar, Button } from '@/components/ui';",
      "import { SidebarSearch } from './SidebarSearch';",
      'export interface LogsaverShellProps { title: string; collapsed?: boolean }',
      'export function LogsaverShell(props: LogsaverShellProps) {',
      '  return (<div><Navbar /><Sidebar /><SidebarSearch /><Button>{props.title}</Button></div>);',
      '}',
    ].join('\n')
  );
  // Excluded shapes must never register.
  write(root, 'src/components/shell/LogsaverShell.test.tsx', 'export function LogsaverShellTest() { return null; }');
  write(root, 'src/components/shell/LogsaverShell.stories.tsx', 'export function LogsaverShellStory() { return null; }');
  write(root, 'src/components/shell/index.tsx', "export * from './LogsaverShell';");
  write(root, 'src/components/node_modules/pkg/Thing.tsx', 'export function Thing() { return null; }');
  write(root, 'src/components/.next/Generated.tsx', 'export function Generated() { return null; }');
  // A helper module with no component export is not a component.
  write(root, 'src/components/format.ts.tsx', 'export const formatCount = (n: number) => String(n);');
  return root;
}

describe('local component discovery (src/components recursive scan)', () => {
  it('discovers nested local components with composedOf and POSIX sourceFile', () => {
    const root = consumerFixture();
    const loaded = loadProjectRegistry(root);
    expect(loaded.specErrors).toEqual([]);
    expect(loaded.discoveredFiles).toContain('src/components/shell/LogsaverShell.tsx');
    expect(loaded.discoveredFiles).toContain('src/components/shell/SidebarSearch.tsx');
    expect(loaded.discoveredFiles.join('\n')).not.toMatch(/test|stories|index|node_modules|\.next|format/);

    const shell = loaded.registry.components.find((c) => c.id === 'logsaver-shell');
    expect(shell).toBeTruthy();
    expect(shell?.sourceFile).toBe('src/components/shell/LogsaverShell.tsx');
    expect(shell?.origin).toBe('local');
    expect(shell?.autoDiscovered).toBe(true);
    expect(shell?.composedOf).toEqual(
      expect.arrayContaining(['navbar', 'sidebar', 'button', 'sidebar-search'])
    );
    const search = loaded.registry.components.find((c) => c.id === 'sidebar-search');
    expect(search?.origin).toBe('local');

    const local = loaded.localComponents.find((c) => c.id === 'logsaver-shell');
    expect(local?.registered).toBe(true);
    expect(local?.sourceFile).toBe('src/components/shell/LogsaverShell.tsx');
  });

  it('registers props from the source signature in the manifest with origin/composedOf', () => {
    const root = consumerFixture();
    const { registry } = loadProjectRegistry(root);
    const { manifest } = buildAtomManifest(root, registry);
    const shell = manifest.components.find((c) => c.id === 'logsaver-shell');
    expect(shell?.origin).toBe('local');
    expect(shell?.sourcePath).toBe('src/components/shell/LogsaverShell.tsx');
    expect(shell?.installed).toBe(true);
    expect(shell?.props).toEqual(expect.arrayContaining(['title', 'collapsed']));
    expect(shell?.requiredProps).toEqual(['title']);
    expect(shell?.composedOf).toEqual(
      expect.arrayContaining(['navbar', 'sidebar', 'button', 'sidebar-search'])
    );
    const button = manifest.components.find((c) => c.id === 'button');
    expect(button?.origin).toBe('package');
  });

  it('preserves composedOf/origin through save and keeps contentHash valid', () => {
    const root = consumerFixture();
    saveProjectRegistry(root, loadProjectRegistry(root).registry);
    const reloaded = loadProjectRegistry(root);
    const shell = reloaded.registry.components.find((c) => c.id === 'logsaver-shell');
    expect(shell?.origin).toBe('local');
    expect(shell?.composedOf).toEqual(
      expect.arrayContaining(['navbar', 'sidebar', 'button', 'sidebar-search'])
    );
    const { manifest } = writeAtomManifest(root, reloaded.registry);
    expect(verifyAtomManifestChecksum(manifest)).toBe(true);
    expect(checkManifestDrift(root, reloaded.registry).ok).toBe(true);
  });

  it('reports duplicate local component ids in different folders', () => {
    const root = fixture();
    write(root, 'src/components/a/Widget.tsx', 'export function Widget() { return null; }');
    write(root, 'src/components/b/Widget.tsx', 'export function Widget() { return null; }');
    const loaded = loadProjectRegistry(root);
    expect(loaded.specErrors.map((e) => e.errors.join(' ')).join('\n')).toMatch(/duplicate/i);
    expect(loaded.registry.components.filter((c) => c.id === 'widget')).toHaveLength(1);
  });

  it('reports a local component colliding with a package component id', () => {
    const root = fixture();
    write(root, 'src/components/Button.tsx', 'export function Button() { return null; }');
    const loaded = loadProjectRegistry(root);
    expect(loaded.specErrors.map((e) => e.errors.join(' ')).join('\n')).toMatch(/button/);
    const button = loaded.registry.components.find((c) => c.id === 'button');
    expect(button?.sourceFile).not.toBe('src/components/Button.tsx');
  });

  it('refuses a symlinked component escaping the project root', () => {
    const root = fixture();
    const outside = fixture();
    write(outside, 'Evil.tsx', 'export function Evil() { return null; }');
    fs.mkdirSync(path.join(root, 'src', 'components'), { recursive: true });
    fs.symlinkSync(path.join(outside, 'Evil.tsx'), path.join(root, 'src', 'components', 'Evil.tsx'));
    const loaded = loadProjectRegistry(root);
    expect(loaded.registry.components.some((c) => c.id === 'evil')).toBe(false);
    expect(loaded.specErrors.map((e) => `${e.file}: ${e.errors.join(' ')}`).join('\n')).toMatch(
      /Evil\.tsx/
    );
  });

  it('honors excludedComponentIds: unregistered local components stay listed for re-register', () => {
    const root = consumerFixture();
    const loaded = loadProjectRegistry(root);
    loaded.registry.excludedComponentIds = ['logsaver-shell'];
    loaded.registry.components = loaded.registry.components.filter(
      (c) => c.id !== 'logsaver-shell'
    );
    saveProjectRegistry(root, loaded.registry);
    const reloaded = loadProjectRegistry(root);
    expect(reloaded.registry.components.some((c) => c.id === 'logsaver-shell')).toBe(false);
    expect(reloaded.registry.excludedComponentIds).toEqual(['logsaver-shell']);
    const local = reloaded.localComponents.find((c) => c.id === 'logsaver-shell');
    expect(local?.registered).toBe(false);
    const { manifest } = buildAtomManifest(root, reloaded.registry);
    expect(manifest.components.some((c) => c.id === 'logsaver-shell')).toBe(false);
  });

  it('does not claim package components for same-named imports from elsewhere', () => {
    const root = fixture();
    // The consumer's own Button/Card, not the package components/ui ones.
    write(root, 'src/lib/widgets.tsx', 'export function Button() { return null; }\nexport function Card() { return null; }');
    write(
      root,
      'src/components/cards/PriceCard.tsx',
      [
        "import { Button } from '../../lib/widgets';",
        "import { Card } from 'some-ui-lib';",
        'export function PriceCard() { return (<Card><Button /></Card>); }',
      ].join('\n')
    );
    const loaded = loadProjectRegistry(root);
    const price = loaded.registry.components.find((c) => c.id === 'price-card');
    expect(price?.origin).toBe('local');
    expect(price?.composedOf ?? []).not.toContain('button');
    expect(price?.composedOf ?? []).not.toContain('card');
    const local = loaded.localComponents.find((c) => c.id === 'price-card');
    expect(local?.composedOf ?? []).not.toContain('button');
  });

  it('still claims package components imported by relative components/ui path', () => {
    const root = fixture();
    write(
      root,
      'src/components/shell/AppShell.tsx',
      [
        "import { Button } from '../ui/Button';",
        'export function AppShell() { return <Button />; }',
      ].join('\n')
    );
    const loaded = loadProjectRegistry(root);
    const shell = loaded.registry.components.find((c) => c.id === 'app-shell');
    expect(shell?.composedOf).toContain('button');
  });

  it('does not claim package components for components/ui-shaped paths elsewhere', () => {
    const root = fixture();
    write(
      root,
      'src/components/shell/OwnUiShell.tsx',
      [
        "import { Button } from '@/lib/components/ui/Button';",
        "import { Card } from 'other-lib/components/ui';",
        'export function OwnUiShell() { return (<Card><Button /></Card>); }',
      ].join('\n')
    );
    const loaded = loadProjectRegistry(root);
    const shell = loaded.registry.components.find((c) => c.id === 'own-ui-shell');
    expect(shell?.origin).toBe('local');
    expect(shell?.composedOf ?? []).not.toContain('button');
    expect(shell?.composedOf ?? []).not.toContain('card');
  });

  it('detects composition through namespace imports', () => {
    const root = fixture();
    write(
      root,
      'src/components/shell/NamespaceShell.tsx',
      [
        "import * as UI from '@/components/ui';",
        'export function NamespaceShell() { return (<div><UI.Button /><UI.Card /></div>); }',
      ].join('\n')
    );
    const loaded = loadProjectRegistry(root);
    const shell = loaded.registry.components.find((c) => c.id === 'namespace-shell');
    expect(shell?.composedOf).toEqual(expect.arrayContaining(['button', 'card']));
  });

  it('does not register exports that only appear in comments or strings', () => {
    const root = fixture();
    write(
      root,
      'src/components/shell/OldShell.tsx',
      [
        '// export function OldShell() { return null; }',
        'export const sample = "export function FakeShell() { return null; }";',
      ].join('\n')
    );
    const loaded = loadProjectRegistry(root);
    expect(loaded.specErrors).toEqual([]);
    expect(loaded.registry.components.some((c) => c.id === 'old-shell')).toBe(false);
    expect(loaded.registry.components.some((c) => c.id === 'fake-shell')).toBe(false);
    expect(loaded.localComponents.some((c) => c.id === 'old-shell')).toBe(false);
  });

  it('discovers default-exported local components instead of skipping or erroring', () => {
    const root = fixture();
    // The three default-export shapes a consumer project actually uses.
    write(
      root,
      'src/components/cards/PriceCard.tsx',
      [
        "import { Button } from '@/components/ui';",
        'export interface PriceCardProps { title: string }',
        'export default function PriceCard(props: PriceCardProps) {',
        '  return (<div>{props.title}<Button /></div>);',
        '}',
      ].join('\n')
    );
    write(
      root,
      'src/components/cards/StockCard.tsx',
      [
        'function StockCard() { return null; }',
        'export default StockCard;',
      ].join('\n')
    );
    write(
      root,
      'src/components/cards/NewsCard.tsx',
      [
        'const NewsCard = () => null;',
        'export { NewsCard as default };',
      ].join('\n')
    );
    write(
      root,
      'src/components/cards/ChartCard.tsx',
      'export default () => null;'
    );
    // Anonymous default in a kebab-case file: file name is identity.
    write(root, 'src/components/cards/badge-card.tsx', 'export default () => null;');
    // A default-exported config object is not a component.
    write(root, 'src/components/cards/CardConfig.tsx', 'export default { tone: "warm" };');
    // A commented-out default export registers nothing.
    write(
      root,
      'src/components/cards/OldCard.tsx',
      '// export default function OldCard() { return null; }'
    );
    const loaded = loadProjectRegistry(root);
    expect(loaded.specErrors).toEqual([]);
    for (const id of ['price-card', 'stock-card', 'news-card', 'chart-card', 'badge-card']) {
      const comp = loaded.registry.components.find((c) => c.id === id);
      expect(comp?.origin, id).toBe('local');
    }
    expect(loaded.registry.components.some((c) => c.id === 'card-config')).toBe(false);
    expect(loaded.registry.components.some((c) => c.id === 'old-card')).toBe(false);
    const price = loaded.registry.components.find((c) => c.id === 'price-card');
    expect(price?.composedOf).toContain('button');
    const { manifest } = buildAtomManifest(root, loaded.registry);
    const priceEntry = manifest.components.find((c) => c.id === 'price-card');
    expect(priceEntry?.exportKind).toBe('default');
    expect(priceEntry?.props).toContain('title');
    expect(priceEntry?.requiredProps).toEqual(['title']);
  });

  it('keeps named import kind when a local component exports both named and default', () => {
    const root = fixture();
    write(
      root,
      'src/components/cards/DualCard.tsx',
      [
        'export function DualCard() { return null; }',
        'export default DualCard;',
      ].join('\n')
    );
    const loaded = loadProjectRegistry(root);
    expect(loaded.specErrors).toEqual([]);
    const { manifest } = buildAtomManifest(root, loaded.registry);
    const entry = manifest.components.find((c) => c.id === 'dual-card');
    expect(entry?.exportKind).toBeUndefined();
  });

  it('resolves default-import aliases by the imported file, not the local name', () => {
    const root = fixture();
    write(
      root,
      'src/components/cards/PriceCard.tsx',
      'export default function PriceCard() { return null; }'
    );
    write(
      root,
      'src/components/cards/StockCard.tsx',
      'export default function StockCard() { return null; }'
    );
    write(
      root,
      'src/components/shell/AppShell.tsx',
      [
        // Aliased default imports: the local name is the designer's
        // choice, the file is the component's identity. The second
        // import even reuses another component's name locally.
        "import Price from '../cards/PriceCard';",
        "import StockCard from '../cards/StockCard';",
        "import Btn from '@/components/ui/Button';",
        'export function AppShell() { return (<div><Price /><StockCard /><Btn /></div>); }',
      ].join('\n')
    );
    const loaded = loadProjectRegistry(root);
    expect(loaded.specErrors).toEqual([]);
    const shell = loaded.registry.components.find((c) => c.id === 'app-shell');
    expect(shell?.composedOf).toEqual(
      expect.arrayContaining(['price-card', 'stock-card', 'button'])
    );

    // A default import locally named after a different component
    // still composes the file it actually imports.
    write(
      root,
      'src/components/shell/MisnamedShell.tsx',
      [
        "import Card from '@/components/ui/Button';",
        'export function MisnamedShell() { return <Card />; }',
      ].join('\n')
    );
    const reloaded = loadProjectRegistry(root);
    const misnamed = reloaded.registry.components.find((c) => c.id === 'misnamed-shell');
    expect(misnamed?.composedOf).toContain('button');
    expect(misnamed?.composedOf ?? []).not.toContain('card');
  });

  it('does not claim composition from commented imports or sample JSX in strings/comments', () => {
    const root = fixture();
    write(
      root,
      'src/components/cards/PriceCard.tsx',
      [
        "import { Button } from '@/components/ui';",
        "// import { Card } from '@/components/ui';",
        'export function PriceCard() {',
        '  const sample = "<Button />";',
        '  // <Button /> <Card />',
        '  return <div>{sample}</div>;',
        '}',
      ].join('\n')
    );
    const loaded = loadProjectRegistry(root);
    const price = loaded.registry.components.find((c) => c.id === 'price-card');
    expect(price?.composedOf ?? []).not.toContain('button');
    expect(price?.composedOf ?? []).not.toContain('card');
  });

  it('does not claim a local component for a same-named external import', () => {
    const root = fixture();
    // The consumer has their own local PriceCard/StockCard registered.
    write(
      root,
      'src/components/cards/PriceCard.tsx',
      'export function PriceCard() { return null; }'
    );
    write(
      root,
      'src/components/cards/StockCard.tsx',
      'export default function StockCard() { return null; }'
    );
    write(
      root,
      'src/components/shell/AppShell.tsx',
      [
        // Same names, but these come from an external library, not
        // the consumer's local components: claiming them would make
        // Figma sync instantiate the local components instead.
        "import { PriceCard } from 'some-ui-lib';",
        "import StockCard from 'some-ui-lib/StockCard';",
        "import * as Lib from '@scope/ui-lib';",
        'export function AppShell() { return (<div><PriceCard /><StockCard /><Lib.PriceCard /></div>); }',
      ].join('\n')
    );
    // A project-internal import of the same local component still counts.
    write(
      root,
      'src/components/shell/InternalShell.tsx',
      [
        "import { PriceCard } from '../cards/PriceCard';",
        'export function InternalShell() { return <PriceCard />; }',
      ].join('\n')
    );
    const loaded = loadProjectRegistry(root);
    const shell = loaded.registry.components.find((c) => c.id === 'app-shell');
    expect(shell?.composedOf ?? []).not.toContain('price-card');
    expect(shell?.composedOf ?? []).not.toContain('stock-card');
    const internal = loaded.registry.components.find((c) => c.id === 'internal-shell');
    expect(internal?.composedOf).toContain('price-card');
  });

  it('keeps the real export name of an acronym local component in a kebab file', () => {
    const root = fixture();
    // HTMLCard does not survive the id round-trip (htmlcard ->
    // Htmlcard): reconstructing the export from the id made plan
    // codegen import a name the file never exports, named the Figma
    // set Htmlcard, and lost the required prop when a sibling *Props
    // made the signature unattributable under the wrong name.
    write(
      root,
      'src/components/html-card.tsx',
      [
        'export interface HTMLCardProps { heading: string }',
        'export interface HTMLCardFooterProps { note?: string }',
        'export function HTMLCard(props: HTMLCardProps) { return null; }',
        'export default HTMLCard;',
      ].join('\n')
    );
    const loaded = loadProjectRegistry(root);
    expect(loaded.specErrors).toEqual([]);
    const { manifest } = buildAtomManifest(root, loaded.registry);
    const card = manifest.components.find((c) => c.id === 'htmlcard');
    expect(card?.exportName).toBe('HTMLCard');
    expect(card?.exportKind).toBeUndefined();
    expect(card?.figma.componentSetName).toBe('HTMLCard');
    expect(card?.props).toContain('heading');
    expect(card?.props).not.toContain('note');
    expect(card?.requiredProps).toEqual(['heading']);

    const missing = validateCompositionRequest(
      { id: 'p', name: 'P', root: { component: 'htmlcard' } } as never,
      manifest as never
    );
    expect(missing.report.ok).toBe(false);
    const { plan, report } = validateCompositionRequest(
      {
        id: 'p',
        name: 'P',
        root: { component: 'htmlcard', props: { heading: '제목' } },
      } as never,
      manifest as never
    );
    expect(report.ok).toBe(true);
    const code = planToReactCode(plan!, manifest);
    expect(code).toContain("import { HTMLCard } from '@/src/components/html-card';");
    expect(code).toContain('<HTMLCard heading="제목" />');
    expect(code).not.toContain('Htmlcard');
  });
});
