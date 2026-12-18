// PR #17 Codex P2 fixes: sidebar width must merge into the existing
// style attribute, group-level disabled must reach generated controls,
// and an untrusted plan id must not break out of the header comment.
import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { planToHtmlCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';
import type { AtomManifest } from '../lib/services/atomManifest';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

function validPlan(request: unknown) {
  const { plan, report } = validateCompositionRequest(request, manifest);
  expect(report.errors).toEqual([]);
  return plan!;
}

describe('plan HTML codegen review fixes', () => {
  it('merges sidebar width into the layout style attribute', () => {
    const code = planToHtmlCode(validPlan({
      id: 'sidebar-width',
      name: 'Sidebar width',
      root: {
        component: 'sidebar',
        layout: { paddingToken: '--atom-space-4' },
        props: { width: '280px' },
      },
    }), manifest);
    const aside = code.split('\n').find((l) => l.includes('data-atom-component="sidebar"'))!;
    expect(aside.match(/style="/g)).toHaveLength(1);
    expect(aside).toContain('padding: var(--atom-space-4)');
    expect(aside).toContain('width:280px');
  });

  it('applies group-level disabled to radio, toggle-group and rating controls', () => {
    const code = planToHtmlCode(validPlan({
      id: 'group-disabled',
      name: 'Group disabled',
      root: {
        component: 'container',
        children: [
          { component: 'radio', props: { 'aria-label': '선택', name: 'r', options: 'a:A, b:B', disabled: true } },
          { component: 'toggle-group', props: { label: '토글', name: 't', options: 'a:A, b:B', disabled: true } },
          { component: 'rating', props: { label: '평점', name: 's', max: 3, disabled: true } },
        ],
      },
    }), manifest);
    expect(code.match(/type="radio"[^>]*disabled/g)).toHaveLength(2);
    expect(code.match(/aria-pressed="[^"]*"[^>]*disabled/g)).toHaveLength(2);
    expect(code.match(/role="radio"[^>]*disabled/g)).toHaveLength(3);
  });

  it('cannot break out of the header comment via the plan id', () => {
    const plan = validPlan({
      id: 'x',
      name: 'X',
      root: { component: 'container' },
    });
    const evil = { ...plan, id: 'a--> <script>alert(1)</script><!--' };
    const code = planToHtmlCode(evil, manifest);
    expect(code).not.toContain('<script>');
    expect(code.split('\n')[0]).toContain('-->');
    expect(code.split('\n')[0].indexOf('-->')).toBe(code.split('\n')[0].length - 3);
  });
});
