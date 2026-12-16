import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { BREAKPOINTS, mediaUp, mediaDown, activeBreakpoint } from '../lib/services/breakpoints';

describe('breakpoint tokens', () => {
  it('match SSOT tokens.json and compiled CSS', () => {
    const ssot = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'tokens/tokens.json'), 'utf8'));
    const css = fs.readFileSync(path.join(process.cwd(), 'css/tokens.css'), 'utf8');
    for (const [name, px] of Object.entries(BREAKPOINTS)) {
      expect(ssot.palette.breakpoint[name].$value).toBe(`${px}px`);
      expect(ssot.palette.breakpoint[name].variable).toBe(`--atom-breakpoint-${name}`);
      expect(css).toContain(`--atom-breakpoint-${name}: ${px}px;`);
    }
  });
  it('media helpers and active breakpoint', () => {
    expect(mediaUp('md')).toBe('(min-width: 768px)');
    expect(mediaDown('md')).toBe('(max-width: 767px)');
    expect(activeBreakpoint(320)).toBe('base');
    expect(activeBreakpoint(768)).toBe('md');
    expect(activeBreakpoint(2000)).toBe('2xl');
  });
});
