import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Avatar } from '../components/ui/Avatar';
import { Badge } from '../components/ui/Badge';

// Pattern audit (clickable non-button surfaces): Card and NavbarBrand
// already turn an onClick div into a keyboard button (role, tabIndex,
// Enter/Space), but Avatar (div) and Badge (span) accepted onClick and
// stayed mouse-only — not focusable, no role, no key activation, and the
// :focus-visible outline only matched the <a> form. A profile avatar or
// filter chip wired with onClick was unreachable by keyboard.
const REPO = path.resolve(__dirname, '..');

describe('clickable Avatar/Badge keyboard access', () => {
  it('Avatar with onClick (no href) is a focusable button', () => {
    const html = renderToStaticMarkup(
      React.createElement(Avatar, { fallback: 'JS', onClick: () => {} } as never),
    );
    expect(html).toContain('role="button"');
    expect(html).toContain('tabindex="0"');
  });

  it('plain and disabled Avatar stay non-interactive', () => {
    const plain = renderToStaticMarkup(React.createElement(Avatar, { fallback: 'JS' } as never));
    expect(plain).not.toContain('role="button"');
    expect(plain).not.toContain('tabindex');
    const disabled = renderToStaticMarkup(
      React.createElement(Avatar, { fallback: 'JS', onClick: () => {}, disabled: true } as never),
    );
    expect(disabled).not.toContain('role="button"');
    expect(disabled).not.toContain('tabindex="0"');
  });

  it('Badge with onClick (no href) is a focusable button', () => {
    const html = renderToStaticMarkup(
      React.createElement(Badge, { onClick: () => {} } as never, '필터'),
    );
    expect(html).toContain('role="button"');
    expect(html).toContain('tabindex="0"');
  });

  it('plain and disabled Badge stay non-interactive', () => {
    const plain = renderToStaticMarkup(React.createElement(Badge, null, '상태'));
    expect(plain).not.toContain('role="button"');
    expect(plain).not.toContain('tabindex');
    const disabled = renderToStaticMarkup(
      React.createElement(Badge, { onClick: () => {}, disabled: true } as never, '준비 중'),
    );
    expect(disabled).not.toContain('role="button"');
    expect(disabled).not.toContain('tabindex="0"');
  });

  it('both activate on Enter/Space and ship a focus outline for the button form', () => {
    for (const file of ['Avatar.tsx', 'Badge.tsx']) {
      const src = fs.readFileSync(path.join(REPO, 'components/ui', file), 'utf-8');
      expect(src, file).toContain("e.key === 'Enter'");
      expect(src, file).toContain("e.key === ' '");
    }
    const css = fs.readFileSync(path.join(REPO, 'css/base/surfaces.css'), 'utf-8');
    expect(css).toContain('.atom-avatar[role="button"]:focus-visible');
    expect(css).toContain('.atom-badge[role="button"]:focus-visible');
  });
});
