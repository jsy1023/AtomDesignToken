import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Avatar } from '../components/ui/Avatar';

// Avatar had three user-visible gaps:
// 1. Once an image failed (or no src was given yet), a later valid src
//    never rendered — hasError was initialised from the first src and
//    never reset, so async profile photos stayed on the fallback.
// 2. status="offline" had no CSS background, so the dot was transparent.
// 3. The status dot and the fallback initials carried no accessible
//    name: screen readers heard the initials (or nothing) and never
//    the person's name or presence state.
describe('Avatar image fallback and status', () => {
  it('renders the image when src is present', () => {
    const html = renderToStaticMarkup(
      React.createElement(Avatar, { src: '/me.png', alt: '정수영' }),
    );
    expect(html).toContain('<img');
    expect(html).toContain('src="/me.png"');
    expect(html).toContain('alt="정수영"');
  });

  it('error state is scoped to the failing src, not sticky', () => {
    const source = fs.readFileSync(
      path.resolve(__dirname, '../components/ui/Avatar.tsx'),
      'utf-8',
    );
    // The failing src is remembered and compared, so a new src retries.
    expect(source).toMatch(/errorSrc\s*!==?\s*src|src\s*!==?\s*errorSrc/);
    expect(source).not.toContain('useState(!src)');
  });

  it('fallback exposes the name, initials are decorative', () => {
    const html = renderToStaticMarkup(
      React.createElement(Avatar, { alt: '정수영', fallback: '정수' }),
    );
    expect(html).toContain('role="img"');
    expect(html).toContain('aria-label="정수영"');
    expect(html).toContain('aria-hidden="true"');
  });

  it('status dot has an accessible label for every state', () => {
    for (const [status, label] of [
      ['online', '온라인'],
      ['offline', '오프라인'],
      ['busy', '바쁨'],
    ] as const) {
      const html = renderToStaticMarkup(
        React.createElement(Avatar, { alt: '정수영', status }),
      );
      expect(html).toContain(`aria-label="${label}"`);
    }
  });

  it('every status has a visible dot color in the bundled CSS', () => {
    const css = fs.readFileSync(
      path.resolve(__dirname, '../css/base/surfaces.css'),
      'utf-8',
    );
    for (const status of ['online', 'offline', 'busy']) {
      const rule = css.match(
        new RegExp(`\\.atom-avatar-status-${status}\\s*\\{([^}]*)\\}`),
      );
      expect(rule, `missing .atom-avatar-status-${status}`).not.toBeNull();
      expect(rule![1]).toContain('background-color');
    }
  });
});
