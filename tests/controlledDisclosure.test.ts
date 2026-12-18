import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Accordion } from '../components/ui/Accordion';
import { Tree } from '../components/ui/Tree';
import { DropdownMenu } from '../components/ui/DropdownMenu';

// Pattern audit (controlled disclosure state): Modal/Sheet/CommandPalette
// expose open + onOpenChange and Tabs/BottomNav expose value +
// onValueChange, but Accordion, Tree, and DropdownMenu kept their open /
// expanded state internal-only. A parent could not open an accordion
// section from search or a deep link, persist tree expansion, force a
// menu closed, or even observe those changes.
const render = (el: unknown, props: Record<string, unknown>) =>
  renderToStaticMarkup(React.createElement(el as never, props as never));

describe('controlled disclosure state', () => {
  it('Accordion renders the controlled openIds, not defaultOpenIds', () => {
    const items = [
      { id: 'fee', title: '수수료', content: '무료' },
      { id: 'limit', title: '한도', content: '1억' },
    ];
    const html = render(Accordion, { items, openIds: ['limit'], defaultOpenIds: ['fee'] });
    expect(html.match(/aria-expanded="true"/g)).toHaveLength(1);
    // The open panel is the second one: only one panel stays hidden and
    // the limit content is not inside a hidden panel.
    expect(html.match(/hidden=""/g)).toHaveLength(1);
    expect(html.indexOf('hidden=""')).toBeLessThan(html.indexOf('무료'));
    expect(html.indexOf('1억')).toBeGreaterThan(html.indexOf('무료'));
  });

  it('Accordion controlled openIds still respects single mode and disabled items', () => {
    const items = [
      { id: 'fee', title: '수수료', content: '무료' },
      { id: 'limit', title: '한도', content: '1억', disabled: true },
    ];
    const html = render(Accordion, { items, openIds: ['limit', 'fee'] });
    expect(html.match(/aria-expanded="true"/g)).toHaveLength(1);
  });

  it('Tree renders controlled expandedIds', () => {
    const data = [
      { id: 'p', label: '부모', children: [{ id: 'c', label: '자식' }] },
    ];
    const collapsed = render(Tree, { data });
    expect(collapsed).not.toContain('자식');
    const expanded = render(Tree, { data, expandedIds: ['p'] });
    expect(expanded).toContain('자식');
    expect(expanded).toContain('aria-expanded="true"');
  });

  it('DropdownMenu renders controlled open and defaultOpen', () => {
    const items = [{ id: 'edit', label: '수정' }];
    expect(render(DropdownMenu, { trigger: '메뉴', items })).not.toContain('role="menu"');
    const open = render(DropdownMenu, { trigger: '메뉴', items, open: true });
    expect(open).toContain('role="menu"');
    expect(open).toContain('aria-expanded="true"');
    expect(render(DropdownMenu, { trigger: '메뉴', items, defaultOpen: true }))
      .toContain('role="menu"');
  });

  it('each component notifies the parent of state changes', () => {
    const src = (file: string) =>
      fs.readFileSync(path.join(process.cwd(), 'components/ui', file), 'utf-8');
    expect(src('Accordion.tsx')).toContain('onOpenChange?.(');
    expect(src('Tree.tsx')).toContain('onExpandedChange?.(');
    expect(src('DropdownMenu.tsx')).toContain('onOpenChange?.(');
  });
});
