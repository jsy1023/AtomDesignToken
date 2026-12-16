import { describe, expect, it, vi } from 'vitest';
import {
  copyTextToClipboard,
  formatTokenValue,
  matchesTokenQuery,
  swatchStyle,
} from '../lib/services/tokenDisplay';
import {
  ALL_COLOR_TOKENS,
  BASE_COLOR_TOKENS,
  LAYOUT_TOKENS,
  PALETTE_COLOR_TOKENS,
  SPACING_TOKENS,
} from '../lib/data/tokens';
import { PaletteRepository } from '../lib/services/studioStore';

describe('token search matching', () => {
  const fields = ['Primary (주요 브랜드 액션)', '--atom-color-primary', 'var(--atom-color-primary)', '#3182f6', 'semantic', 'palette.color.blue.500'];
  it('matches however the token is typed', () => {
    for (const q of [
      'primary',
      '--atom-color-primary',
      'var(--atom-color-primary)',
      'atom color primary',
      'atom_color_primary',
      '#3182F6',
      '3182f6',
      'blue 500',
      'blue500',
      'semantic primary',
      '',
    ]) {
      expect(matchesTokenQuery(fields, q), q).toBe(true);
    }
  });
  it('requires every term', () => {
    expect(matchesTokenQuery(fields, 'primary emerald')).toBe(false);
    expect(matchesTokenQuery(fields, 'palette danger')).toBe(false);
  });
});

describe('token value formatting + swatches', () => {
  it('uppercases hex only', () => {
    expect(formatTokenValue('#3182f6')).toBe('#3182F6');
    expect(formatTokenValue('var(--atom-color-primary)')).toBe('var(--atom-color-primary)');
    expect(formatTokenValue('rgba(0, 0, 0, 0.1)')).toBe('rgba(0, 0, 0, 0.1)');
  });
  it('paints white/alpha swatches over a checkerboard', () => {
    const style = swatchStyle('#ffffff');
    expect(style.backgroundImage).toContain('linear-gradient(#ffffff, #ffffff)');
    expect(style.backgroundImage).toContain('repeating-conic-gradient');
  });
});

describe('clipboard copy honesty', () => {
  it('resolves true only on a real write', async () => {
    await expect(
      copyTextToClipboard('x', { writeText: vi.fn().mockResolvedValue(undefined) })
    ).resolves.toBe(true);
  });
  it('falls back when clipboard rejects, and reports failure', async () => {
    const rejecting = vi.fn().mockRejectedValue(new Error('denied'));
    await expect(
      copyTextToClipboard('x', { writeText: rejecting, fallbackCopy: () => true })
    ).resolves.toBe(true);
    await expect(
      copyTextToClipboard('x', { writeText: rejecting, fallbackCopy: () => false })
    ).resolves.toBe(false);
    await expect(
      copyTextToClipboard('x', {
        writeText: rejecting,
        fallbackCopy: () => {
          throw new Error('nope');
        },
      })
    ).resolves.toBe(false);
  });
});

describe('color token tiers for display', () => {
  it('includes Tier 1 palette and Tier 2 semantic, incl. secondary', () => {
    expect(PALETTE_COLOR_TOKENS.length).toBeGreaterThanOrEqual(63);
    expect(PALETTE_COLOR_TOKENS.every((t) => t.tier === 'palette')).toBe(true);
    expect(BASE_COLOR_TOKENS.every((t) => t.tier === 'semantic')).toBe(true);
    expect(ALL_COLOR_TOKENS).toHaveLength(BASE_COLOR_TOKENS.length + PALETTE_COLOR_TOKENS.length);
    for (const v of ['--atom-color-secondary', '--atom-color-secondary-hover', '--atom-palette-blue-500', '--atom-palette-white']) {
      expect(ALL_COLOR_TOKENS.some((t) => t.variable === v), v).toBe(true);
    }
  });
  it('shows resolved values, never var() as the raw value', () => {
    for (const t of ALL_COLOR_TOKENS) {
      expect(t.value, t.variable).toMatch(/^#[0-9a-f]{6}$/i);
    }
    const legacy = ALL_COLOR_TOKENS.find((t) => t.variable === '--atom-status-success');
    expect(legacy?.reference).toBe('var(--atom-color-success)');
    const primary = ALL_COLOR_TOKENS.find((t) => t.variable === '--atom-color-primary');
    expect(primary?.reference).toBe('palette.color.blue.600');
  });
  it('has no duplicate variables', () => {
    const vars = ALL_COLOR_TOKENS.map((t) => t.variable);
    expect(new Set(vars).size).toBe(vars.length);
  });
});

describe('non-color token display data', () => {
  it('sorts spacing ascending (1.5/2.5/3.5 in place)', () => {
    const px = SPACING_TOKENS.map((t) => t.px);
    expect(px).toEqual([...px].sort((a, b) => a - b));
  });
  it('includes breakpoints in layout tokens', () => {
    expect(LAYOUT_TOKENS.some((t) => t.type === 'breakpoint' && t.variable === '--atom-breakpoint-md')).toBe(true);
  });
});

describe('studio palette search', () => {
  const palettes = [
    { id: '--atom-palette-blue-500', name: 'Blue 500', category: 'color' as const, value: '#3182f6', family: 'blue', description: '브랜드 블루' },
    { id: '--atom-radius-md', name: 'Radius Medium', category: 'radius' as const, value: '8px' },
  ];
  it('matches var(), hex without #, and description terms', () => {
    for (const q of ['var(--atom-palette-blue-500)', '3182f6', '#3182F6', 'blue 500', '브랜드']) {
      const found = PaletteRepository.filterTokens(palettes, { category: 'all', family: 'all', query: q });
      expect(found.map((p) => p.id), q).toEqual(['--atom-palette-blue-500']);
    }
  });
});
