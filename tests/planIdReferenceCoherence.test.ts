import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

// Pattern audit (plan id references): tabs defaultValue, select/radio
// defaultValue, and tree defaultExpandedIds already reject references
// that name nothing, but tree selectedId, bottom-nav active, and
// accordion openIds did not. selectedId "lib" (node ids are paths like
// "src/lib"), active "profile" with no such item, and openIds "item-9"
// on a two-item accordion all validated, then generated screens with
// nothing selected/current/open. References to disabled nodes/items
// were likewise accepted and silently dropped (or, for tree, rendered
// selected+disabled). Accordion mode "single" with two openIds also
// validated while codegen opened only the first.
const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

const validate = (root: unknown) =>
  validateCompositionRequest({ title: '참조', root } as never, manifest);

describe('plan id reference coherence', () => {
  it('rejects tree selectedId naming no node, suggesting a real path id', () => {
    const { plan, report } = validate({
      component: 'tree',
      props: { data: 'src > lib, docs', selectedId: 'lib' },
    });
    expect(plan).toBeNull();
    const error = report.errors.find((e) => e.path.endsWith('.selectedId'));
    expect(error?.message).toContain('lib');
    expect(error?.suggestion).toContain('src/lib');
  });

  it('rejects tree selectedId naming a disabled node', () => {
    const { report } = validate({
      component: 'tree',
      props: { data: 'src > disabled:lib, docs', selectedId: 'src/lib' },
    });
    expect(report.errors.some((e) => e.path.endsWith('.selectedId'))).toBe(true);
  });

  it('accepts tree selectedId naming an enabled node and renders it selected', () => {
    const { plan, report } = validate({
      component: 'tree',
      props: { data: 'src > lib, docs', selectedId: 'src/lib' },
    });
    expect(report.errors).toEqual([]);
    expect(planToHtmlCode(plan!, manifest)).toContain('aria-selected="true"');
  });

  it('rejects bottom-nav active naming no item or a disabled item', () => {
    for (const active of ['profile', 'search']) {
      const { report } = validate({
        component: 'bottom-nav',
        props: { items: 'home:홈:/, disabled:search:검색:/search', active },
      });
      expect(report.errors.some((e) => e.path.endsWith('.active'))).toBe(true);
    }
  });

  it('accepts bottom-nav active naming an enabled item', () => {
    const { plan, report } = validate({
      component: 'bottom-nav',
      props: { items: 'home:홈:/, search:검색:/search', active: 'search' },
    });
    expect(report.errors).toEqual([]);
    expect(planToHtmlCode(plan!, manifest)).toContain('aria-current="page"');
  });

  it('rejects accordion openIds beyond the item count', () => {
    const { report } = validate({
      component: 'accordion',
      props: { items: '제목:내용, 제목2:내용2', openIds: 'item-9' },
    });
    expect(report.errors.some((e) => e.path.endsWith('.openIds'))).toBe(true);
  });

  it('rejects accordion openIds without items to name', () => {
    const { report } = validate({
      component: 'accordion',
      props: { openIds: 'item-1' },
    });
    expect(report.errors.some((e) => e.path.endsWith('.openIds'))).toBe(true);
  });

  it('rejects accordion openIds that name no generated item (item-0, item-01)', () => {
    // Generated ids are 1-based canonical "item-1".."item-N"; a 0-based
    // "item-0" (the natural AI spelling) or zero-padded "item-01"
    // validated, then opened nothing in every generated format.
    for (const openIds of ['item-0', 'item-01']) {
      const { plan, report } = validate({
        component: 'accordion',
        props: { items: '제목:내용, 제목2:내용2', openIds },
      });
      expect(plan).toBeNull();
      const error = report.errors.find((e) => e.path.endsWith('.openIds'));
      expect(error?.message).toContain(openIds);
      expect(error?.suggestion).toContain('item-1');
    }
  });

  it('rejects accordion openIds naming a disabled item', () => {
    // React Accordion never opens a disabled item while the HTML
    // <details> spelling opened it, so the same plan diverged by format.
    const { plan, report } = validate({
      component: 'accordion',
      props: { items: 'disabled:제목:내용, 제목2:내용2', openIds: 'item-1' },
    });
    expect(plan).toBeNull();
    const error = report.errors.find((e) => e.path.endsWith('.openIds'));
    expect(error?.message).toContain('disabled');
    expect(error?.suggestion).toContain('item-2');
  });

  it('accepts a repeated openId in single mode as one open item', () => {
    const { plan, report } = validate({
      component: 'accordion',
      props: { items: '제목:내용, 제목2:내용2', openIds: 'item-1,item-1' },
    });
    expect(report.errors).toEqual([]);
    expect(planToHtmlCode(plan!, manifest).match(/<details[^>]* open>/g)).toHaveLength(1);
  });

  it('rejects multiple openIds in single mode, accepts them in multiple mode', () => {
    const single = validate({
      component: 'accordion',
      props: { items: '제목:내용, 제목2:내용2', mode: 'single', openIds: 'item-1,item-2' },
    });
    expect(single.report.errors.some((e) => e.path.endsWith('.openIds'))).toBe(true);
    const multiple = validate({
      component: 'accordion',
      props: { items: '제목:내용, 제목2:내용2', mode: 'multiple', openIds: 'item-1,item-2' },
    });
    expect(multiple.report.errors).toEqual([]);
  });
});
