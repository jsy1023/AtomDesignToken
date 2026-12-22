import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Avatar } from '../components/ui/Avatar';
import { Badge } from '../components/ui/Badge';
import { Breadcrumb } from '../components/ui/Breadcrumb';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { CommandPalette } from '../components/ui/CommandPalette';
import { DropdownMenu } from '../components/ui/DropdownMenu';
import { Nav, NavDropdownItem, NavLink } from '../components/ui/Nav';
import { NavbarBrand, NavbarLink } from '../components/ui/Navbar';
import { SidebarMenuButton, SidebarMenuItem } from '../components/ui/Sidebar';
import { Stepper } from '../components/ui/Stepper';
import { TabsTrigger } from '../components/ui/Tabs';
import { Tree } from '../components/ui/Tree';
import type { AtomManifest } from '../lib/services/atomManifest';

// Pattern audit (new-tab hint): the site's own target="_blank" links gained
// a screen-reader "(새 탭에서 열림)" hint last cycle, but every shipped
// link surface in components/ui still opens a new tab silently — a screen
// reader user gets no warning that focus/context will change (WCAG
// G200/G201). Button/Card/Tabs and the Nav/Sidebar/Navbar sub-links also
// had no locale prop at all, so the hint could not be localized.
const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

const HINT_KO = '(새 탭에서 열림)';
const EXT = 'https://example.com/docs';

describe('component new-tab screen-reader hint', () => {
  it('every _blank link surface announces the new tab (ko default)', () => {
    const surfaces: Array<[string, string]> = [
      ['button', renderToStaticMarkup(React.createElement(Button, { href: EXT, target: '_blank' } as never, '문서'))],
      ['card', renderToStaticMarkup(React.createElement(Card, { href: EXT, target: '_blank' } as never, '문서'))],
      ['badge', renderToStaticMarkup(React.createElement(Badge, { href: EXT, target: '_blank' } as never, '문서'))],
      ['avatar', renderToStaticMarkup(React.createElement(Avatar, { href: EXT, target: '_blank', fallback: '문' } as never))],
      ['breadcrumb', renderToStaticMarkup(React.createElement(Breadcrumb, { items: [{ label: '문서', href: EXT, target: '_blank' }, { label: '현재' }] } as never))],
      ['tabs', renderToStaticMarkup(React.createElement(TabsTrigger, { value: 'docs', href: EXT, target: '_blank' } as never, '문서'))],
      ['nav-link', renderToStaticMarkup(React.createElement(Nav, null, React.createElement(NavLink, { href: EXT, target: '_blank' } as never, '문서')))],
      ['nav-dropdown-item', renderToStaticMarkup(React.createElement(NavDropdownItem, { href: EXT, target: '_blank', title: '문서' } as never))],
      ['navbar-brand', renderToStaticMarkup(React.createElement(NavbarBrand, { href: EXT, target: '_blank' } as never, '브랜드'))],
      ['navbar-link', renderToStaticMarkup(React.createElement(NavbarLink, { href: EXT, target: '_blank' } as never, '문서'))],
      ['sidebar-item', renderToStaticMarkup(React.createElement(SidebarMenuItem, { label: '문서', href: EXT, target: '_blank' } as never))],
      ['sidebar-button', renderToStaticMarkup(React.createElement(SidebarMenuButton, { href: EXT, target: '_blank' } as never, '문서'))],
      ['stepper', renderToStaticMarkup(React.createElement(Stepper, { steps: [{ label: '약관', href: EXT, target: '_blank' }, '완료'], current: 1 } as never))],
      ['tree', renderToStaticMarkup(React.createElement(Tree, { data: [{ id: 'docs', label: '문서', href: EXT, target: '_blank' }] } as never))],
      ['dropdown-menu', renderToStaticMarkup(React.createElement(DropdownMenu, { trigger: '메뉴', defaultOpen: true, items: [{ id: 'docs', label: '문서', href: EXT, target: '_blank' }] } as never))],
      ['command-palette', renderToStaticMarkup(React.createElement(CommandPalette, { open: true, items: [{ id: 'docs', label: '문서', href: EXT, target: '_blank' }] } as never))],
    ];
    for (const [name, html] of surfaces) {
      expect(html, name).toContain('target="_blank"');
      expect(html, name).toContain(HINT_KO);
      expect(html, name).toContain('atom-sr-only');
    }
  });

  it('hint follows locale where the surface accepts one', () => {
    const en = renderToStaticMarkup(React.createElement(Button, { href: EXT, target: '_blank', locale: 'en' } as never, 'Docs'));
    expect(en).toContain('(opens in new tab)');
    const ja = renderToStaticMarkup(React.createElement(Card, { href: EXT, target: '_blank', locale: 'ja' } as never, '文書'));
    expect(ja).toContain('(新しいタブで開く)');
    const tab = renderToStaticMarkup(React.createElement(TabsTrigger, { value: 'docs', href: EXT, target: '_blank', locale: 'en' } as never, 'Docs'));
    expect(tab).toContain('(opens in new tab)');
  });

  it('same-tab and disabled links carry no hint', () => {
    const same = renderToStaticMarkup(React.createElement(Button, { href: '/docs' } as never, '문서'));
    expect(same).not.toContain(HINT_KO);
    const disabled = renderToStaticMarkup(React.createElement(Button, { href: EXT, target: '_blank', disabled: true } as never, '문서'));
    expect(disabled).not.toContain(HINT_KO);
    const cardDisabled = renderToStaticMarkup(React.createElement(Card, { href: EXT, target: '_blank', disabled: true } as never, '문서'));
    expect(cardDisabled).not.toContain(HINT_KO);
  });

  it('manifest registers locale for button, card, tabs, navbar', () => {
    for (const id of ['button', 'card', 'tabs', 'navbar']) {
      const comp = manifest.components.find((c) => c.id === id);
      expect(comp, id).toBeTruthy();
      expect(comp!.props, id).toContain('locale');
    }
  });
});
