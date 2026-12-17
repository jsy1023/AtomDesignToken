import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { supportModuleImports } from '../lib/services/componentDeps';
import { treeNavAction, type TreeNavNode } from '../components/ui/keyboardNav';

const read = (f: string) => fs.readFileSync(path.join(process.cwd(), 'components/ui', f), 'utf-8');

// a (open) > a1, a2(disabled), a3 ; b (closed parent) ; c (leaf)
const visible: TreeNavNode[] = [
  { id: 'a', parentId: null, hasChildren: true, expanded: true },
  { id: 'a1', parentId: 'a', hasChildren: false, expanded: false },
  { id: 'a2', parentId: 'a', hasChildren: false, expanded: false, disabled: true },
  { id: 'a3', parentId: 'a', hasChildren: false, expanded: false },
  { id: 'b', parentId: null, hasChildren: true, expanded: false },
  { id: 'c', parentId: null, hasChildren: false, expanded: false },
];

describe('Tree keyboard pattern', () => {
  it('Up/Down move through visible nodes, skipping disabled, without wrapping', () => {
    expect(treeNavAction('ArrowDown', visible, 'a')).toEqual({ type: 'focus', id: 'a1' });
    expect(treeNavAction('ArrowDown', visible, 'a1')).toEqual({ type: 'focus', id: 'a3' });
    expect(treeNavAction('ArrowUp', visible, 'a3')).toEqual({ type: 'focus', id: 'a1' });
    expect(treeNavAction('ArrowDown', visible, 'c')).toBeNull();
    expect(treeNavAction('ArrowUp', visible, 'a')).toBeNull();
  });

  it('Right expands a closed parent, then moves to its first child; leaf does nothing', () => {
    expect(treeNavAction('ArrowRight', visible, 'b')).toEqual({ type: 'expand', id: 'b' });
    expect(treeNavAction('ArrowRight', visible, 'a')).toEqual({ type: 'focus', id: 'a1' });
    expect(treeNavAction('ArrowRight', visible, 'c')).toBeNull();
  });

  it('Left collapses an open parent, otherwise moves to the parent', () => {
    expect(treeNavAction('ArrowLeft', visible, 'a')).toEqual({ type: 'collapse', id: 'a' });
    expect(treeNavAction('ArrowLeft', visible, 'a3')).toEqual({ type: 'focus', id: 'a' });
    expect(treeNavAction('ArrowLeft', visible, 'b')).toBeNull();
  });

  it('Home/End jump to first/last focusable node', () => {
    expect(treeNavAction('Home', visible, 'c')).toEqual({ type: 'focus', id: 'a' });
    expect(treeNavAction('End', visible, 'a')).toEqual({ type: 'focus', id: 'c' });
    expect(treeNavAction('Home', visible, 'a')).toBeNull();
  });

  it('Tree uses roving tabindex and puts treeitem on the focusable node', () => {
    const src = read('Tree.tsx');
    expect(src).toContain('treeNavAction');
    expect(src).toContain('tabIndex={node.id === rovingId ? 0 : -1}');
    expect(src).toContain('role="treeitem"');
    // `atomsystem add tree` must copy the keyboardNav support module along.
    expect(supportModuleImports(src)).toContain('keyboardNav.ts');
  });
});
