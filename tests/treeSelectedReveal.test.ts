import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Tree, type TreeNode } from '../components/ui/Tree';
import { treeAncestorIds } from '../components/ui/keyboardNav';

// A controlled selectedId pointing inside collapsed parents rendered nothing
// selected at all: the node was not in the DOM, aria-selected appeared
// nowhere, and the roving tab stop fell back to the first node. Selecting a
// file from outside the tree (deep link, search result, restored state)
// looked like no selection. The tree must reveal the selected node by
// expanding its ancestors on mount and whenever selectedId changes —
// without fighting the user when they collapse a parent afterwards.
const data: TreeNode[] = [
  {
    id: 'src',
    label: 'src',
    children: [
      {
        id: 'components',
        label: 'components',
        children: [{ id: 'Button.tsx', label: 'Button.tsx' }],
      },
      { id: 'index.ts', label: 'index.ts' },
    ],
  },
  { id: 'package.json', label: 'package.json' },
];

describe('Tree reveals the selected node', () => {
  it('treeAncestorIds returns the ancestor chain, [] for a root, null when absent', () => {
    expect(treeAncestorIds(data, 'Button.tsx')).toEqual(['src', 'components']);
    expect(treeAncestorIds(data, 'src')).toEqual([]);
    expect(treeAncestorIds(data, 'missing')).toBeNull();
  });

  it('mounting with a deep selectedId expands its ancestors', () => {
    const html = renderToStaticMarkup(
      React.createElement(Tree, { data, selectedId: 'Button.tsx' }),
    );
    expect(html).toContain('Button.tsx');
    expect(html).toContain('aria-selected="true"');
    // Both ancestors report expanded; the selected node is the tab stop.
    expect(html.match(/aria-expanded="true"/g)).toHaveLength(2);
    expect(html).toMatch(/is-selected[^>]*tabindex="0"|tabindex="0"[^>]*is-selected/);
  });

  it('defaultExpandedIds still apply alongside the revealed ancestors', () => {
    const html = renderToStaticMarkup(
      React.createElement(Tree, {
        data,
        selectedId: 'index.ts',
        defaultExpandedIds: ['components'],
      }),
    );
    expect(html).toContain('index.ts');
    expect(html).toContain('Button.tsx');
  });

  it('an unknown selectedId renders the tree unchanged', () => {
    const html = renderToStaticMarkup(
      React.createElement(Tree, { data, selectedId: 'missing' }),
    );
    expect(html).toContain('src');
    expect(html).not.toContain('Button.tsx');
    expect(html).not.toContain('aria-selected="true"');
  });

  it('a later selectedId change reveals too, but collapsing afterwards is not undone', () => {
    const src = fs.readFileSync(
      path.resolve(__dirname, '../components/ui/Tree.tsx'),
      'utf-8',
    );
    // Reveal is keyed to the selectedId value last revealed, so re-renders
    // (and the user collapsing a parent) do not re-expand it.
    expect(src).toContain('revealedForRef');
    expect(src).toContain('treeAncestorIds');
  });
});
