import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';
import { COMPONENT_NAME_ALIASES } from '../packages/figma-plugin/src/componentAliases';
import { COMPONENT_ALIASES, resolveAddName } from '../lib/services/componentDeps';
import { fixCompositionPlan } from '../lib/services/planFix';
import type { AtomManifest } from '../lib/services/atomManifest';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8')
) as AtomManifest;

/**
 * `atomsystem add dialog` installed Modal, but a composition plan
 * naming "dialog" was rejected as an unknown component and
 * `plan --fix` could not repair it ("tag" even suggested "nav").
 * The conversational-design surface must resolve the same
 * unambiguous synonyms/forms as `add`, through one shared table,
 * while still rejecting genuinely unknown components.
 */
describe('composition plan component-name aliases', () => {
  it('maps synonyms and typed forms to registered ids, reporting each rewrite', () => {
    const { plan, report } = validateCompositionRequest(
      {
        id: 'alias-test',
        name: 'Alias',
        root: {
          component: 'container',
          children: [
            { component: 'dialog', props: { children: '확인' } },
            { component: 'BottomNav' },
            { component: 'tag', props: { children: 'New' } },
            { component: 'divider' },
            { component: 'dropdown' },
            { component: 'text-field' },
            { component: 'drawer' },
            { component: 'button.tsx', props: { children: '저장' } },
            { component: 'dropdownMenu' },
            { component: 'bottomnav' },
            { component: 'sidemenu' },
          ],
        },
      },
      manifest
    );
    expect(report.errors).toEqual([]);
    expect(report.ok).toBe(true);
    expect(plan?.root.children?.map((c) => c.component)).toEqual([
      'modal',
      'bottom-nav',
      'badge',
      'separator',
      'dropdown-menu',
      'input',
      'offcanvas',
      'button',
      'dropdown-menu',
      'bottom-nav',
      'sidebar',
    ]);
    const mapped = report.mappings.filter((m) => m.code === 'component-name-mapped');
    expect(mapped).toHaveLength(11);
    expect(mapped[0].message).toContain('"dialog" mapped to registered id "modal"');
    expect(report.usedComponents.map((c) => c.id)).toContain('modal');
  });

  it('every alias resolves in plans exactly as it does for add (one shared table)', () => {
    expect(COMPONENT_ALIASES).toBe(COMPONENT_NAME_ALIASES);
    for (const [alias, target] of Object.entries(COMPONENT_NAME_ALIASES)) {
      expect(resolveAddName(alias), alias).toEqual({ name: target, kind: 'alias' });
      const { plan, report } = validateCompositionRequest({ component: alias }, manifest);
      expect(report.errors, alias).toEqual([]);
      expect(plan?.root.component, alias).toBe(target);
    }
  });

  it('genuinely unknown names stay rejected instead of guessing', () => {
    for (const name of ['popover', 'spinner', 'fancy-hero']) {
      const { plan, report } = validateCompositionRequest({ component: name }, manifest);
      expect(plan, name).toBeNull();
      expect(report.errors[0].code, name).toBe('unknown-component');
    }
  });

  it('plan --fix rewrites aliases to registered ids', () => {
    const result = fixCompositionPlan(
      {
        root: {
          component: 'container',
          children: [
            { component: 'dialog', props: { children: '확인' } },
            { component: 'tag', props: { children: 'New' } },
            { component: 'divider' },
          ],
        },
      },
      manifest
    );
    expect(result.ok).toBe(true);
    const fixed = result.fixed as { root: { children: { component: string }[] } };
    expect(fixed.root.children.map((c) => c.component)).toEqual(['modal', 'badge', 'separator']);
    expect(result.fixes.map((f) => f.message)).toContain('component "dialog" -> "modal"');
  });
});
