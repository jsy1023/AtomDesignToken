import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

// Pattern audit (initial tab / expanded tree): Tabs defaultValue and
// Tree defaultExpandedIds are real uncontrolled props, but neither was
// registered in the manifest, so a plan rejected them as unknown props.
// A screen that should open on the "완료" tab or with the src folder
// expanded always generated on the first tab / fully collapsed.
const manifest = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

const validate = (component: string, props: Record<string, unknown>) =>
  validateCompositionRequest({ root: { component, props } }, manifest);

describe('plan initial tab and expanded tree props', () => {
  it('tabs defaultValue names the tab label to open on', () => {
    const tabs = validate('tabs', { children: '전체 / 진행 중 / 완료', defaultValue: '완료' });
    expect(tabs.report.ok, JSON.stringify(tabs.report.errors)).toBe(true);
    const react = planToReactCode(tabs.plan!, manifest);
    expect(react).toContain('defaultValue="tab-3"');
    expect(react).not.toContain('defaultValue="완료"');
    const html = planToHtmlCode(tabs.plan!, manifest);
    expect(html).toContain('aria-selected="true"');
    expect(html.indexOf('aria-selected="true"')).toBeGreaterThan(html.indexOf('진행 중'));
  });

  it('tree defaultExpandedIds names node ids to start expanded', () => {
    const tree = validate('tree', {
      data: 'src > components, src > lib, README',
      defaultExpandedIds: 'src',
    });
    expect(tree.report.ok, JSON.stringify(tree.report.errors)).toBe(true);
    expect(planToReactCode(tree.plan!, manifest)).toContain('defaultExpandedIds={["src"]}');
    const html = planToHtmlCode(tree.plan!, manifest);
    expect(html).toContain('aria-expanded="true"');
  });

  it('rejects initial state the component cannot show', () => {
    // A default tab naming no label (or a disabled one) opens on nothing.
    expect(validate('tabs', { children: '전체 / 완료', defaultValue: '보류' }).report.ok).toBe(false);
    expect(validate('tabs', { children: '전체 / disabled:완료', defaultValue: '완료' }).report.ok).toBe(false);
    expect(validate('tabs', { defaultValue: '완료' }).report.ok).toBe(false);
    expect(validate('tabs', { children: '전체 / 완료', defaultValue: 2 }).report.ok).toBe(false);
    // Expanding an unknown node or a leaf expands nothing.
    expect(validate('tree', { data: 'src > lib', defaultExpandedIds: 'docs' }).report.ok).toBe(false);
    expect(validate('tree', { data: 'src > lib', defaultExpandedIds: 'src/lib' }).report.ok).toBe(false);
    expect(validate('tree', { defaultExpandedIds: 'src' }).report.ok).toBe(false);
    expect(validate('tree', { data: 'src > lib', defaultExpandedIds: '' }).report.ok).toBe(false);
  });
});
