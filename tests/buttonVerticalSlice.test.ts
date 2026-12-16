import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  buildAtomManifest,
  collectResolvedTokenValues,
  validateTemplate,
  type AtomManifest,
  type TemplateNode,
} from '../lib/services/atomManifest';
import { loadProjectRegistry } from '../lib/services/studioRegistryServer';
import { compileTokensToCss } from '../src/tokenCompiler';
import {
  componentFingerprint,
  planManifestSync,
  validateAtomManifest,
} from '../packages/figma-plugin/src/manifestSync';

/**
 * Button vertical slice (roadmap step 3): prove, hop by hop, that changing
 * one SSOT token value propagates
 *   tokens/tokens.json -> generated CSS -> React Button -> template
 *   -> atom.manifest.json -> Figma sync plan (in-place update)
 * without changing the component identity. The token change happens only in
 * a temporary fixture copy; the repo's design values are never modified.
 */

const tempDirs: string[] = [];
const BASE_VALUE = '#1b64da'; // palette.color.blue.600 in the SSOT
const CHANGED_VALUE = '#7c3aed';

function createFixtureProject(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-button-slice-'));
  tempDirs.push(dir);
  for (const sub of ['tokens', 'css/base', 'components/ui', 'templates']) {
    fs.mkdirSync(path.join(dir, sub), { recursive: true });
  }
  const copy = (rel: string) =>
    fs.copyFileSync(path.resolve(process.cwd(), rel), path.join(dir, rel));
  copy('tokens/tokens.json');
  copy('css/tokens.css');
  copy('css/atom-ui.css');
  copy('css/base/buttons.css');
  copy('components/ui/Button.tsx');
  copy('templates/dashboard.template.json');
  fs.writeFileSync(
    path.join(dir, 'package.json'),
    JSON.stringify({ name: 'button-slice-fixture', version: '1.2.3' }),
    'utf-8'
  );
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true });
  }
});

function buildManifest(proj: string): AtomManifest {
  const { registry } = loadProjectRegistry(proj);
  const { manifest, templateErrors } = buildAtomManifest(proj, registry);
  expect(templateErrors).toEqual([]);
  return manifest;
}

function findButtonNode(node: TemplateNode): TemplateNode | null {
  if (node.component === 'button' && node.props?.variant === 'primary') return node;
  for (const child of node.children || []) {
    const found = findButtonNode(child);
    if (found) return found;
  }
  for (const slot of Object.values(node.slots || {})) {
    for (const child of slot) {
      const found = findButtonNode(child);
      if (found) return found;
    }
  }
  return null;
}

describe('Button vertical slice: token -> CSS -> React -> template -> manifest -> Figma plan', () => {
  it('propagates a palette value change through every hop with stable identity', () => {
    const proj = createFixtureProject();
    const tokensPath = path.join(proj, 'tokens', 'tokens.json');
    const tokens = JSON.parse(fs.readFileSync(tokensPath, 'utf-8'));

    // Hop 0 — SSOT tiers: palette blue-600 feeds theme semantic primary,
    // which the button component tier binds as its primary background.
    expect(tokens.palette.color.blue['600'].$value).toBe(BASE_VALUE);
    expect(tokens.palette.color.blue['600'].variable).toBe('--atom-palette-blue-600');
    expect(tokens.theme.semantic.primary.$value).toBe('{palette.color.blue.600}');
    expect(tokens.theme.semantic.primary.variable).toBe('--atom-color-primary');

    // Hop 1 — generated CSS carries the value; semantic var aliases palette.
    const baselineCss = compileTokensToCss(tokens);
    expect(baselineCss).toContain(`--atom-palette-blue-600: ${BASE_VALUE};`);
    expect(baselineCss).toContain('--atom-color-primary: var(--atom-palette-blue-600);');

    // Hop 2 — React Button selects the primary class; the class (not the
    // component source) binds the token variable. No hardcoded value.
    const buttonSource = fs.readFileSync(path.join(proj, 'components/ui/Button.tsx'), 'utf-8');
    expect(buttonSource).toContain("'atom-btn-primary'");
    expect(buttonSource).not.toContain(BASE_VALUE);
    const buttonsCss = fs.readFileSync(path.join(proj, 'css/base/buttons.css'), 'utf-8');
    expect(buttonsCss).toMatch(
      /\.atom-btn-primary \{[^}]*background-color: var\(--atom-color-primary/
    );

    // Hop 3 — template references the registered button + token refs and
    // validates against the manifest contract.
    const template = JSON.parse(
      fs.readFileSync(path.join(proj, 'templates/dashboard.template.json'), 'utf-8')
    );
    const buttonNode = findButtonNode(template.root);
    expect(buttonNode?.props?.componentType).toBe('solid');
    expect(buttonNode?.tokenRefs).toContain('--atom-color-primary');

    // Hop 4 — manifest records Button identity, bindings and Figma naming.
    const baseline = buildManifest(proj);
    const { registry } = loadProjectRegistry(proj);
    expect(
      validateTemplate(template, baseline.components, baseline.tokens.ids, 'templates/dashboard.template.json')
    ).toEqual([]);
    expect(registry).toBeTruthy();
    const baselineButton = baseline.components.find((c) => c.id === 'button');
    expect(baselineButton).toBeTruthy();
    expect(baselineButton!.tokenBindings.primary.background).toBe('--atom-color-primary');
    expect(baselineButton!.figma.componentSetName).toBe('Button');
    expect(baselineButton!.figma.variantProperties.variant).toContain('primary');
    expect(baselineButton!.tokenValueHash).toMatch(/^[0-9a-f]{64}$/);
    const dashboard = baseline.templates.find((t) => t.id === 'dashboard');
    expect(dashboard?.componentRefs).toContain('button');
    expect(dashboard?.tokenRefs).toContain('--atom-color-primary');
    expect(validateAtomManifest(baseline).ok).toBe(true);

    // A component that does not reference the primary/blue tokens must not
    // be disturbed by the change (scoping evidence for the Figma plan).
    const unaffected = baseline.components.find(
      (c) =>
        c.id !== 'button' &&
        !c.tokenRefs.includes('--atom-color-primary') &&
        !c.tokenRefs.includes('--atom-palette-blue-600')
    );
    expect(unaffected).toBeTruthy();

    // --- Change exactly one SSOT value in the fixture and regenerate. ---
    tokens.palette.color.blue['600'].$value = CHANGED_VALUE;
    fs.writeFileSync(tokensPath, `${JSON.stringify(tokens, null, 2)}\n`, 'utf-8');
    const changedCss = compileTokensToCss(tokens);
    fs.writeFileSync(path.join(proj, 'css/tokens.css'), changedCss, 'utf-8');

    // Hop 1 again — CSS reflects the new value through the same alias.
    expect(changedCss).toContain(`--atom-palette-blue-600: ${CHANGED_VALUE};`);
    expect(changedCss).not.toContain(`--atom-palette-blue-600: ${BASE_VALUE};`);
    expect(changedCss).toContain('--atom-color-primary: var(--atom-palette-blue-600);');

    // Hop 4 again — same component id/bindings/source, new value hash and
    // new manifest contentHash; template still validates.
    const changed = buildManifest(proj);
    const changedButton = changed.components.find((c) => c.id === 'button');
    expect(changedButton!.id).toBe(baselineButton!.id);
    expect(changedButton!.tokenBindings).toEqual(baselineButton!.tokenBindings);
    expect(changedButton!.sourceHash).toBe(baselineButton!.sourceHash);
    expect(changedButton!.tokenValueHash).not.toBe(baselineButton!.tokenValueHash);
    expect(changed.contentHash).not.toBe(baseline.contentHash);
    expect(validateAtomManifest(changed).ok).toBe(true);
    const changedUnaffected = changed.components.find((c) => c.id === unaffected!.id);
    expect(changedUnaffected!.tokenValueHash).toBe(unaffected!.tokenValueHash);

    // Hop 5 — Figma sync plan: previously synced Button node (stamped with
    // the baseline fingerprint) is an in-place `update` of the same node,
    // never a create/duplicate; with the baseline manifest it is unchanged.
    const existing = [
      {
        nodeId: '1:2',
        name: 'AtomSystem / Button',
        manifestId: 'button',
        fingerprint: componentFingerprint(baselineButton!),
        isComponentSet: true,
      },
    ];
    const unchangedPlan = planManifestSync(JSON.parse(JSON.stringify(baseline)), existing, ['button']);
    expect(unchangedPlan.entries).toHaveLength(1);
    expect(unchangedPlan.entries[0].action).toBe('unchanged');
    expect(unchangedPlan.entries[0].existingNodeId).toBe('1:2');

    const updatePlan = planManifestSync(JSON.parse(JSON.stringify(changed)), existing, ['button']);
    expect(updatePlan.entries).toHaveLength(1);
    expect(updatePlan.entries[0].action).toBe('update');
    expect(updatePlan.entries[0].existingNodeId).toBe('1:2');
    expect(updatePlan.entries[0].adopt).toBe(false);
    expect(updatePlan.counts.create).toBe(0);
  });
});

describe('structured token values in tokenValueHash', () => {
  it('canonicalizes composite typography values instead of "[object Object]"', () => {
    const proj = createFixtureProject();
    const before = collectResolvedTokenValues(proj).get('--atom-font-display');
    expect(before).toBeTruthy();
    expect(before).not.toContain('[object Object]');
    expect(before).toContain('fontSize');
    expect(before).toContain('lineHeight');

    const tokensPath = path.join(proj, 'tokens', 'tokens.json');
    const tokens = JSON.parse(fs.readFileSync(tokensPath, 'utf-8'));
    // Mutate whichever node owns --atom-font-display's composite value.
    const mutate = (node: any): boolean => {
      if (!node || typeof node !== 'object') return false;
      if (node.variable === '--atom-font-display' && node.$value?.fontSize) {
        node.$value.fontSize = '40px';
        return true;
      }
      return Object.values(node).some(mutate);
    };
    expect(mutate(tokens)).toBe(true);
    fs.writeFileSync(tokensPath, `${JSON.stringify(tokens, null, 2)}\n`, 'utf-8');

    const after = collectResolvedTokenValues(proj).get('--atom-font-display');
    expect(after).toContain('40px');
    expect(after).not.toBe(before);
  });
});
