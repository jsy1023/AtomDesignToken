import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Tree } from '../components/ui/Tree';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';
import { parsePlanTreeData } from '../packages/figma-plugin/src/planOptions';

// Pattern audit (tree node links): Button/Card/Pagination/BottomNav/
// Sidebar/DropdownMenu/Badge/Avatar/Stepper gained link rendering, but
// Tree nodes were a plain div[role=treeitem]. In a file explorer or docs
// tree the nodes are navigation, yet they could not middle-click, copy a
// link, or be crawled, and a plan could not express a node URL at all.
// This closes the link pattern audit.
const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

const plan = (props: Record<string, unknown>) => ({
  title: 'docs tree',
  root: { component: 'tree', props },
});

describe('Tree node links', () => {
  it('renders the label as an anchor for a node with href, plain otherwise', () => {
    const html = renderToStaticMarkup(
      React.createElement(Tree, {
        data: [
          { id: 'src', label: 'src', href: '/src', children: [{ id: 'src/lib', label: 'lib', href: '/src/lib' }] },
          { id: 'readme', label: 'README' },
        ],
        defaultExpandedIds: ['src'],
      } as never),
    );
    expect(html).toContain('href="/src"');
    expect(html).toContain('href="/src/lib"');
    expect(html).toContain('README');
    expect(html.match(/<a /g)).toHaveLength(2);
    // The roving tabindex owns the single tab stop; anchors stay out of it.
    expect(html).toContain('tabindex="-1"');
  });

  it('_blank node merges noopener noreferrer', () => {
    const html = renderToStaticMarkup(
      React.createElement(Tree, {
        data: [{ id: 'docs', label: '문서', href: 'https://example.com/docs', target: '_blank', rel: 'nofollow' }],
      } as never),
    );
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="nofollow noopener noreferrer"');
  });

  it('disabled node drops href and leaves the tab order', () => {
    const html = renderToStaticMarkup(
      React.createElement(Tree, {
        data: [{ id: 'secret', label: '비공개', href: '/secret', disabled: true }],
      } as never),
    );
    expect(html).not.toContain('href="/secret"');
    expect(html).toContain('aria-disabled="true"');
    expect(html).toContain('tabindex="-1"');
  });

  it('keeps plain rendering unchanged without href', () => {
    const html = renderToStaticMarkup(
      React.createElement(Tree, { data: [{ id: 'a', label: '폴더' }] }),
    );
    expect(html).not.toContain('<a ');
    expect(html).toContain('폴더');
  });

  it('Enter activates the anchor, Space keeps select/toggle', () => {
    const src = fs.readFileSync(path.join(REPO, 'components/ui/Tree.tsx'), 'utf-8');
    // Enter on an href node delegates to the label anchor (real
    // navigation); Space and href-less Enter keep the existing
    // toggle/select behavior.
    expect(src).toContain("e.key === 'Enter' && node.href && !node.disabled");
    expect(src).toContain('querySelector');
  });

  it('plan data carries node hrefs through validation and React codegen', () => {
    const props = { data: 'src:/src > lib:/src/lib, README:/readme, 메모', selectedId: 'src/lib' };
    const { plan: validated, report } = validateCompositionRequest(plan(props), manifest);
    expect(report.errors).toEqual([]);
    const code = planToReactCode(validated!, manifest);
    expect(code).toContain('href: "/src"');
    expect(code).toContain('href: "/src/lib"');
    expect(code).toContain('href: "/readme"');
    // Node ids stay label paths, so selectedId keeps naming them.
    expect(code).toContain('id: "src/lib"');
  });

  it('plan HTML codegen emits anchors for linked nodes only', () => {
    const { plan: validated, report } = validateCompositionRequest(
      plan({ data: 'src:/src > lib:/src/lib, disabled:secret:/secret, README' }),
      manifest,
    );
    expect(report.errors).toEqual([]);
    const html = planToHtmlCode(validated!, manifest);
    expect(html).toContain('<a class="atom-tree-label atom-tree-link" href="/src">src</a>');
    expect(html).toContain('<a class="atom-tree-label atom-tree-link" href="/src/lib">lib</a>');
    expect(html).not.toContain('href="/secret"');
    expect(html).toContain('aria-disabled="true"');
    expect(html).toContain('README');
  });

  it('plan validation rejects empty or spaced hrefs', () => {
    for (const data of ['README:', 'README:/my docs', 'src > lib:']) {
      const { report } = validateCompositionRequest(plan({ data }), manifest);
      expect(report.errors.length, data).toBeGreaterThan(0);
    }
  });

  it('labels with a non-href colon keep their old meaning', () => {
    const parsed = parsePlanTreeData('회의 12:30, src > lib');
    expect(parsed.error).toBeNull();
    expect(parsed.nodes![0]).toEqual({ id: '회의 12:30', label: '회의 12:30' });
  });
});
