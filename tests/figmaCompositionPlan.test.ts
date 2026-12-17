import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  EXAMPLE_COMPOSITION_PLAN,
  compositionCanAssemble,
  compositionPlanToTemplate,
  formatCompositionReportLines,
  parseCompositionPlanJson,
  planCompositionAssembly,
  validateCompositionRequest,
} from '../packages/figma-plugin/src/compositionPlan';
import {
  validateAtomManifest,
  type ExistingFigmaComponent,
} from '../packages/figma-plugin/src/manifestSync';
import { validateTemplate } from '../lib/services/atomManifest';

const manifest = JSON.parse(
  fs.readFileSync(path.join(process.cwd(), 'atom.manifest.json'), 'utf-8')
);
const dashboard = JSON.parse(
  fs.readFileSync(path.join(process.cwd(), 'templates/dashboard.template.json'), 'utf-8')
);

const validRequest = {
  id: 'login-card',
  name: 'Login card',
  layout: { backgroundToken: '--atom-color-primary-subtle', gapToken: '--atom-space-4' },
  root: {
    component: 'container',
    props: { componentType: 'boxed', variant: 'standard' },
    layout: { direction: 'vertical', gapToken: '--atom-space-4' },
    children: [
      {
        component: 'card',
        props: { componentType: 'outlined', variant: 'elevated' },
        layout: { gapToken: '--atom-space-3', paddingToken: '--atom-space-4' },
        children: [
          { component: 'badge', props: { children: 'Active', variant: 'success' } },
          { component: 'input', props: { componentType: 'outlined', variant: 'standard' } },
          {
            component: 'button',
            props: { children: '저장하기', componentType: 'solid', size: 'md', variant: 'primary' },
            tokenRefs: ['--atom-color-primary'],
          },
        ],
      },
    ],
  },
};

describe('figma composition plan core', () => {
  it('validates a nested request from real manifest components', () => {
    const { plan, report } = validateCompositionRequest(validRequest, manifest);
    expect(report.errors).toEqual([]);
    expect(report.ok).toBe(true);
    expect(plan?.root.component).toBe('container');
    expect(report.nodeCount).toBe(5);
    expect(report.usedComponents).toEqual([
      { id: 'badge', count: 1 },
      { id: 'button', count: 1 },
      { id: 'card', count: 1 },
      { id: 'container', count: 1 },
      { id: 'input', count: 1 },
    ]);
    expect(report.usedTokens).toContain('--atom-color-primary');
    expect(report.usedTokens).toContain('--atom-space-4');
    expect(report.manifestContentHash).toBe(manifest.contentHash);
  });

  it('produces a plan that passes template validation unchanged', () => {
    const { plan } = validateCompositionRequest(validRequest, manifest);
    expect(plan).not.toBeNull();
    const template = compositionPlanToTemplate(plan!);
    const errors = validateTemplate(
      template as never,
      manifest.components,
      manifest.tokens.ids,
      'templates/login-card.template.json'
    );
    expect(errors).toEqual([]);
  });

  it('accepts the existing dashboard template as a request', () => {
    const { plan, report } = validateCompositionRequest(dashboard, manifest);
    expect(report.errors).toEqual([]);
    expect(plan?.id).toBe('dashboard');
  });

  it('rejects an unknown component instead of inventing one', () => {
    const { plan, report } = validateCompositionRequest(
      { component: 'hero-banner', props: { children: 'Hi' } },
      manifest
    );
    expect(plan).toBeNull();
    expect(report.errors[0].code).toBe('unknown-component');
    expect(report.errors[0].message).toContain('hero-banner');
  });

  it('maps PascalCase and Figma set names to registered ids, reporting the rewrite', () => {
    const { plan, report } = validateCompositionRequest(
      {
        component: 'Card',
        children: [{ component: 'AtomSystem / Button', props: { variant: 'Primary', children: 'OK' } }],
      },
      manifest
    );
    expect(report.ok).toBe(true);
    expect(plan?.root.component).toBe('card');
    expect(plan?.root.children?.[0].component).toBe('button');
    expect(plan?.root.children?.[0].props?.variant).toBe('primary');
    expect(report.mappings.map((m) => m.code)).toContain('component-name-mapped');
    expect(report.mappings.map((m) => m.code)).toContain('variant-mapped');
  });

  it('rejects unknown variant, type and prop values', () => {
    const badVariant = validateCompositionRequest(
      { component: 'button', props: { variant: 'neon' } },
      manifest
    );
    expect(badVariant.plan).toBeNull();
    expect(badVariant.report.errors[0].code).toBe('unknown-variant');

    const badType = validateCompositionRequest(
      { component: 'button', props: { componentType: 'glass' } },
      manifest
    );
    expect(badType.report.errors[0].code).toBe('unknown-type');

    const badProp = validateCompositionRequest(
      { component: 'button', props: { glowIntensity: 3 } },
      manifest
    );
    expect(badProp.report.errors[0].code).toBe('unknown-prop');
  });

  it('rejects raw hex/spacing values in favor of token refs', () => {
    const rawLayout = validateCompositionRequest(
      { component: 'card', layout: { gap: '16px' } },
      manifest
    );
    expect(rawLayout.plan).toBeNull();
    expect(rawLayout.report.errors[0].code).toBe('raw-value');
    expect(rawLayout.report.errors[0].suggestion).toContain('gapToken');

    const rawTokenField = validateCompositionRequest(
      { component: 'button', tokenRefs: ['#3182f6'] },
      manifest
    );
    expect(rawTokenField.report.errors[0].code).toBe('raw-value');

    const rawStyle = validateCompositionRequest(
      { component: 'card', style: { background: '#ffffff' } },
      manifest
    );
    expect(rawStyle.report.errors.map((e) => e.code)).toContain('unknown-node-key');
  });

  it('rejects unknown and malformed token refs, maps var() refs', () => {
    const unknown = validateCompositionRequest(
      { component: 'button', tokenRefs: ['--atom-color-neon'] },
      manifest
    );
    expect(unknown.report.errors[0].code).toBe('unknown-token');

    const malformed = validateCompositionRequest(
      { component: 'card', layout: { gapToken: 'neon-glow' } },
      manifest
    );
    expect(malformed.report.errors[0].code).toBe('malformed-token-ref');

    const mapped = validateCompositionRequest(
      { component: 'card', layout: { gapToken: 'var(--atom-space-4)' } },
      manifest
    );
    expect(mapped.report.ok).toBe(true);
    expect(mapped.plan?.root.layout?.gapToken).toBe('--atom-space-4');
  });

  it('validates nested children recursively with paths', () => {
    const { plan, report } = validateCompositionRequest(
      {
        component: 'container',
        children: [
          { component: 'card', children: [{ component: 'button', props: { variant: 'neon' } }] },
        ],
      },
      manifest
    );
    expect(plan).toBeNull();
    expect(report.errors[0].path).toBe('root.children[0].children[0].props.variant');
  });

  it('rejects a tampered manifest before validating the request', () => {
    const tampered = { ...manifest, name: 'edited' };
    const { plan, report } = validateCompositionRequest(validRequest, tampered);
    expect(plan).toBeNull();
    expect(report.errors[0].code).toBe('invalid-manifest');
  });

  it('plans assembly against synced sets and reports missing ones', () => {
    const { plan } = validateCompositionRequest(validRequest, manifest);
    const validated = validateAtomManifest(manifest).manifest!;
    const existing: ExistingFigmaComponent[] = [
      { nodeId: '1', name: 'AtomSystem / Container', manifestId: 'container', isComponentSet: true },
      { nodeId: '2', name: 'AtomSystem / Card', manifestId: 'card', isComponentSet: true },
      { nodeId: '3', name: 'AtomSystem / Badge', manifestId: 'badge', isComponentSet: true },
      // Input matched by legacy name adoption, button not synced yet.
      { nodeId: '4', name: 'AtomSystem / Input', manifestId: null, isComponentSet: true },
    ];
    const assembly = planCompositionAssembly(plan!, validated, existing);
    expect(assembly.ready).toBe(false);
    expect(assembly.missingComponentIds).toEqual(['button']);
    const buttonStep = assembly.steps.find((s) => s.componentId === 'button');
    expect(buttonStep?.action).toBe('missing-report');
    expect(buttonStep?.variant).toBe('primary');
    expect(buttonStep?.text).toBe('저장하기');
    const inputStep = assembly.steps.find((s) => s.componentId === 'input');
    expect(inputStep?.action).toBe('instantiate');
    expect(inputStep?.existingNodeId).toBe('4');
  });

  it('assembly is ready when every component is synced', () => {
    const { plan } = validateCompositionRequest(validRequest, manifest);
    const validated = validateAtomManifest(manifest).manifest!;
    const existing: ExistingFigmaComponent[] = ['container', 'card', 'badge', 'input', 'button'].map(
      (id, i) => ({
        nodeId: String(i + 1),
        name: `AtomSystem / ${id}`,
        manifestId: id,
        isComponentSet: true,
      })
    );
    const assembly = planCompositionAssembly(plan!, validated, existing);
    expect(assembly.ready).toBe(true);
    expect(assembly.steps).toHaveLength(5);
    expect(assembly.steps[0].childPaths).toEqual(['root.children[0]']);
  });

  it('parses pasted plan JSON and reports syntax problems as issues', () => {
    expect(parseCompositionPlanJson('').error?.code).toBe('empty-plan');
    expect(parseCompositionPlanJson('   ').error?.code).toBe('empty-plan');
    expect(parseCompositionPlanJson('{ "root": ').error?.code).toBe('invalid-json');
    expect(parseCompositionPlanJson('[1,2]').error?.code).toBe('invalid-request');
    expect(parseCompositionPlanJson('"button"').error?.code).toBe('invalid-request');
    const ok = parseCompositionPlanJson(JSON.stringify(validRequest));
    expect(ok.error).toBeNull();
    expect(validateCompositionRequest(ok.request, manifest).report.ok).toBe(true);
  });

  it('built-in example validates and matches the copy embedded in ui.html', () => {
    const { report } = validateCompositionRequest(EXAMPLE_COMPOSITION_PLAN, manifest);
    expect(report.errors).toEqual([]);
    expect(report.ok).toBe(true);

    const uiHtml = fs.readFileSync(
      path.join(process.cwd(), 'packages/figma-plugin/src/ui.html'),
      'utf-8'
    );
    const match = uiHtml.match(/const EXAMPLE_COMPOSITION_PLAN_JSON = `([\s\S]*?)`;/);
    expect(match).not.toBeNull();
    expect(JSON.parse(match![1])).toEqual(EXAMPLE_COMPOSITION_PLAN);
    // The UI flow must stay wired to the dry-run + assemble messages.
    expect(uiHtml).toContain('VALIDATE_COMPOSITION_PLAN');
    expect(uiHtml).toContain('ASSEMBLE_COMPOSITION_PLAN');
    expect(uiHtml).toContain('btnPlanAssemble');
  });

  it('gates assembly on validation and synced components', () => {
    const { plan, report } = validateCompositionRequest(validRequest, manifest);
    const validated = validateAtomManifest(manifest).manifest!;
    expect(compositionCanAssemble(report, null).canAssemble).toBe(false);

    const missing = planCompositionAssembly(plan!, validated, []);
    const gate = compositionCanAssemble(report, missing);
    expect(gate.canAssemble).toBe(false);
    expect(gate.reason).toContain('button');

    const existing: ExistingFigmaComponent[] = report.usedComponents.map((c, i) => ({
      nodeId: String(i + 1),
      name: `AtomSystem / ${c.id}`,
      manifestId: c.id,
      isComponentSet: true,
    }));
    const ready = planCompositionAssembly(plan!, validated, existing);
    expect(compositionCanAssemble(report, ready).canAssemble).toBe(true);

    const bad = validateCompositionRequest({ component: 'nope' }, manifest);
    expect(compositionCanAssemble(bad.report, ready).canAssemble).toBe(false);
  });

  it('formats report lines with errors, suggestions, mappings and missing', () => {
    const bad = validateCompositionRequest(
      { component: 'card', layout: { gap: '16px' } },
      manifest
    );
    const badLines = formatCompositionReportLines(bad.report, null);
    expect(badLines[0]).toContain('검증 실패');
    expect(badLines.join('\n')).toContain('[raw-value] root.layout.gap');
    expect(badLines.join('\n')).toContain('제안:');

    const { plan, report } = validateCompositionRequest(
      { component: 'Card', children: [{ component: 'Button', props: { children: 'OK' } }] },
      manifest
    );
    const validated = validateAtomManifest(manifest).manifest!;
    const assembly = planCompositionAssembly(plan!, validated, []);
    const lines = formatCompositionReportLines(report, assembly, ['variant 경고']);
    const text = lines.join('\n');
    expect(lines[0]).toContain('검증 통과');
    expect(text).toContain('자동 매핑');
    expect(text).toContain('button×1');
    expect(text).toContain('아직 동기화되지 않은 컴포넌트: button, card');
    expect(text).toContain('variant 경고');
  });
});

import { figmaAutoLayoutAlignment } from '../packages/figma-plugin/src/compositionPlan';

describe('figmaAutoLayoutAlignment (Codex P2 regression)', () => {
  it('maps validated align/justify onto Figma auto-layout fields', () => {
    expect(figmaAutoLayoutAlignment({ align: 'center', justify: 'space-between' })).toEqual({
      primaryAxisAlignItems: 'SPACE_BETWEEN',
      counterAxisAlignItems: 'CENTER',
      stretchChildren: false,
    });
    expect(figmaAutoLayoutAlignment({ align: 'stretch', justify: 'end' })).toEqual({
      primaryAxisAlignItems: 'MAX',
      counterAxisAlignItems: 'MIN',
      stretchChildren: true,
    });
    expect(figmaAutoLayoutAlignment(undefined)).toEqual({
      primaryAxisAlignItems: 'MIN',
      counterAxisAlignItems: 'MIN',
      stretchChildren: false,
    });
  });
});

import { pickVariantByAxes } from '../packages/figma-plugin/src/compositionPlan';
describe('pickVariantByAxes', () => {
  it('matches axis assignments exactly, not substrings', () => {
    const names = ['variant=primary-hover, type=solid', 'variant=primary, type=solid'];
    expect(pickVariantByAxes(names, { variant: 'primary', type: 'solid' })).toEqual({ index: 1, matched: true });
  });
  it('matches plain scene name segments', () => {
    expect(pickVariantByAxes(['Primary', 'Ghost'], { variant: 'ghost' })).toEqual({ index: 1, matched: true });
  });
  it('reports unmatched when an axis is missing', () => {
    const r = pickVariantByAxes(['variant=primary'], { variant: 'primary', type: 'ghost' });
    expect(r.matched).toBe(false);
  });
});

import { figmaSlotFrameNames } from '../packages/figma-plugin/src/compositionPlan';

describe('slot placement metadata', () => {
  it('manifest registers default slots only on container-like components', () => {
    const byId = new Map<string, any>(manifest.components.map((c: any) => [c.id, c]));
    expect(byId.get('card').slots).toEqual(['default']);
    expect(byId.get('container').slots).toEqual(['default']);
    expect(byId.get('button').slots).toEqual([]);
  });

  it('rejects child nodes under a leaf component and unknown slots', () => {
    const leaf = validateCompositionRequest(
      { component: 'button', children: [{ component: 'badge' }] },
      manifest
    );
    expect(leaf.report.ok).toBe(false);
    expect(leaf.report.errors.some((e) => e.code === 'no-default-slot')).toBe(true);

    const unknownSlot = validateCompositionRequest(
      { component: 'card', slots: { header: [{ component: 'badge' }] } },
      manifest
    );
    expect(unknownSlot.report.ok).toBe(false);
    expect(unknownSlot.report.errors.some((e) => e.code === 'unknown-slot')).toBe(true);
  });

  it('accepts slots.default and groups assembly placements by slot', () => {
    const { plan, report } = validateCompositionRequest(
      { component: 'card', slots: { default: [{ component: 'badge', props: { children: 'x' } }] } },
      manifest
    );
    expect(report.ok).toBe(true);
    const validated = validateAtomManifest(manifest).manifest!;
    const assembly = planCompositionAssembly(plan!, validated, [
      { nodeId: '1', name: 'AtomSystem / Card', manifestId: 'card' },
      { nodeId: '2', name: 'AtomSystem / Badge', manifestId: 'badge' },
    ] as never);
    expect(assembly.steps[0].slotPlacements).toEqual([
      { slot: 'default', childPaths: ['root.slots.default[0]'] },
    ]);
    expect(figmaSlotFrameNames('default')).toContain('slot:default');
  });

  it('template validation rejects unknown slots', () => {
    const errors = validateTemplate(
      {
        id: 'bad-slot', name: 'Bad',
        root: { component: 'card', slots: { footer: [{ component: 'badge' }] } },
      } as never,
      manifest.components,
      manifest.tokens.ids,
      'templates/bad-slot.template.json'
    );
    expect(errors.some((e) => e.includes('unknown slot "footer"'))).toBe(true);
  });
});
