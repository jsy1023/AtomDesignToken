import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Tree, type TreeNode } from '../components/ui/Tree';

// Tree items rendered without aria-level / aria-setsize / aria-posinset.
// The children group is a sibling of the treeitem, not nested inside it, so
// assistive tech had no way to announce depth or sibling position
// ("level 3, 2 of 5") — every node sounded like a flat root item.
const data: TreeNode[] = [
  {
    id: 'src',
    label: 'src',
    children: [
      {
        id: 'components',
        label: 'components',
        children: [
          { id: 'Button.tsx', label: 'Button.tsx' },
          { id: 'Card.tsx', label: 'Card.tsx' },
        ],
      },
      { id: 'index.ts', label: 'index.ts' },
    ],
  },
  { id: 'package.json', label: 'package.json' },
];

function treeItems(html: string): string[] {
  return html.match(/<div[^>]*role="treeitem"[^>]*>/g) ?? [];
}

describe('Tree aria position', () => {
  it('every treeitem reports level, set size, and position in set', () => {
    const html = renderToStaticMarkup(
      React.createElement(Tree, {
        data,
        defaultExpandedIds: ['src', 'components'],
      }),
    );
    const items = treeItems(html);
    expect(items).toHaveLength(6);
    const positions = items.map((tag) => [
      /aria-level="(\d+)"/.exec(tag)?.[1],
      /aria-setsize="(\d+)"/.exec(tag)?.[1],
      /aria-posinset="(\d+)"/.exec(tag)?.[1],
    ]);
    expect(positions).toEqual([
      ['1', '2', '1'], // src
      ['2', '2', '1'], // components
      ['3', '2', '1'], // Button.tsx
      ['3', '2', '2'], // Card.tsx
      ['2', '2', '2'], // index.ts
      ['1', '2', '2'], // package.json
    ]);
  });

  it('collapsed children are absent and roots still report position', () => {
    const html = renderToStaticMarkup(React.createElement(Tree, { data }));
    const items = treeItems(html);
    expect(items).toHaveLength(2);
    expect(items[0]).toContain('aria-level="1"');
    expect(items[0]).toContain('aria-setsize="2"');
    expect(items[0]).toContain('aria-posinset="1"');
    expect(items[1]).toContain('aria-posinset="2"');
  });
});
