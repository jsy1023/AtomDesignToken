import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { PaletteVariable, StudioComponentDefinition } from '../lib/data/studioData';
import type { StudioTheme } from '../lib/data/themeData';
import {
  auditPaletteTokens,
  contrastBadges,
  emptyPaletteHistory,
  isDuplicatePaletteId,
  isRedoShortcut,
  isUndoShortcut,
  matchesUsageFilter,
  normalizeHex,
  previewFamilyScale,
  pushPaletteHistory,
  redoPaletteHistory,
  resolvePaletteHex,
  shiftHexLightness,
  slugifyPaletteTokenId,
  undoPaletteHistory,
} from '../lib/services/paletteWorkbench';

const REPO = path.resolve(__dirname, '..');

const palettes: PaletteVariable[] = [
  { id: '--atom-palette-blue-500', name: 'Blue 500', category: 'color', family: 'blue', value: '#3b82f6' },
  { id: '--atom-palette-blue-50', name: 'Blue 50', category: 'color', family: 'blue', value: '#eff6ff' },
  { id: '--atom-palette-alias', name: 'Alias', category: 'color', family: 'blue', value: 'var(--atom-palette-blue-500)' },
  { id: '--atom-palette-orphan-500', name: 'Orphan 500', category: 'color', family: 'orphan', value: '#7c7c7c' },
  { id: '--atom-space-4', name: 'Space 4', category: 'size', family: 'spacing', value: '16px' },
];

const components = [
  {
    id: 'button',
    name: 'Button',
    variables: [
      {
        id: 'primary',
        name: 'Primary',
        tokenBindings: { background: '--atom-palette-blue-500' },
        typeBindings: { solid: { background: '--atom-palette-blue-500' } },
      },
    ],
  },
] as unknown as StudioComponentDefinition[];

const themes = [
  {
    id: 'ocean-blue',
    name: 'Ocean Blue',
    paletteBindings: { primary: '--atom-palette-blue-500', bgPrimary: '--atom-palette-blue-50' },
  },
] as unknown as StudioTheme[];

const statusTokens = [
  {
    id: '--atom-color-info',
    key: 'info',
    name: 'Info',
    description: '',
    paletteId: '--atom-palette-blue-500',
    hoverPaletteId: '--atom-palette-blue-500',
    subtlePaletteId: '--atom-palette-blue-50',
  },
] as never[];

describe('palette workbench audit', () => {
  it('joins component bindings, theme refs, status refs and aliases', () => {
    const audits = auditPaletteTokens({
      palettes,
      components,
      themes,
      statusTokens,
      contrastReferences: { bgPrimary: '#ffffff', textPrimary: '#0f172a' },
    });
    const blue = audits.get('--atom-palette-blue-500')!;
    expect(blue.used).toBe(true);
    expect(blue.componentSites).toEqual([
      { componentId: 'button', componentName: 'Button', variableId: 'primary', propertyKey: 'background' },
      {
        componentId: 'button',
        componentName: 'Button',
        variableId: 'primary',
        propertyKey: 'background',
        typeId: 'solid',
      },
    ]);
    expect(blue.themeRefs).toEqual([{ themeId: 'ocean-blue', themeName: 'Ocean Blue', slot: 'primary' }]);
    expect(blue.statusRefs).toEqual(['--atom-color-info']);
    expect(blue.aliasRefs).toEqual(['--atom-palette-alias']);
    expect(blue.impactCount).toBe(5);

    const orphan = audits.get('--atom-palette-orphan-500')!;
    expect(orphan.used).toBe(false);
    expect(matchesUsageFilter(orphan, 'unused')).toBe(true);
    expect(matchesUsageFilter(blue, 'used')).toBe(true);
    expect(matchesUsageFilter(blue, 'unused')).toBe(false);
  });

  it('merges remote API usage without duplicating local sites', () => {
    const audits = auditPaletteTokens({
      palettes,
      components,
      themes,
      statusTokens,
      contrastReferences: { bgPrimary: '#ffffff', textPrimary: '#0f172a' },
      remoteSites: new Map([
        [
          '--atom-palette-orphan-500',
          [{ componentId: 'badge', componentName: 'Badge', variableId: 'neutral', propertyKey: 'background' }],
        ],
      ]),
      remoteUsedIds: new Set(['--atom-space-4']),
    });
    expect(audits.get('--atom-palette-orphan-500')!.used).toBe(true);
    expect(audits.get('--atom-space-4')!.used).toBe(true);
  });

  it('flags only colors failing AA against every reference', () => {
    const audits = auditPaletteTokens({
      palettes,
      components,
      themes,
      statusTokens,
      contrastReferences: { bgPrimary: '#ffffff', textPrimary: '#0f172a' },
    });
    // Mid gray: ~4.2:1 on white and ~4.3:1 under near-black text.
    expect(audits.get('--atom-palette-orphan-500')!.contrastWarning).toBe(true);
    // Light tint passes under body text; blue 500 passes under body text too.
    expect(audits.get('--atom-palette-blue-50')!.contrastWarning).toBe(false);
    expect(audits.get('--atom-palette-blue-500')!.contrastWarning).toBe(false);
    // Non-color tokens never carry contrast badges.
    expect(audits.get('--atom-space-4')!.contrast).toEqual([]);
  });

  it('resolves alias chains and rejects cycles / non-colors', () => {
    expect(resolvePaletteHex(palettes, palettes[2])).toBe('#3b82f6');
    expect(resolvePaletteHex(palettes, palettes[4])).toBeNull();
    const cyclic: PaletteVariable[] = [
      { id: '--a', name: 'A', category: 'color', value: 'var(--b)' },
      { id: '--b', name: 'B', category: 'color', value: 'var(--a)' },
    ];
    expect(resolvePaletteHex(cyclic, cyclic[0])).toBeNull();
    expect(normalizeHex('#ABC')).toBe('#aabbcc');
    expect(normalizeHex('16px')).toBeNull();
  });

  it('reports numeric contrast badges with PASS/FAIL at 4.5', () => {
    const badges = contrastBadges('#000000', { bgPrimary: '#ffffff', textPrimary: '#000000' });
    expect(badges.find((b) => b.reference === 'white')).toMatchObject({ ratio: 21, pass: true });
    expect(badges.find((b) => b.reference === 'textPrimary')).toMatchObject({ ratio: 1, pass: false });
  });
});

describe('palette token creation helpers', () => {
  it('slugifies names into --atom-palette- ids', () => {
    expect(slugifyPaletteTokenId('Brand Cyan 500')).toBe('--atom-palette-brand-cyan-500');
    expect(slugifyPaletteTokenId('  Blue / 600 ')).toBe('--atom-palette-blue-600');
    expect(slugifyPaletteTokenId('브랜드')).toBe('');
  });

  it('detects duplicate ids with or without the --atom- prefix', () => {
    expect(isDuplicatePaletteId(palettes, '--atom-palette-blue-500')).toBe(true);
    expect(isDuplicatePaletteId(palettes, 'palette-blue-500')).toBe(true);
    expect(isDuplicatePaletteId(palettes, '--atom-palette-cyan-500')).toBe(false);
    expect(isDuplicatePaletteId(palettes, '')).toBe(false);
  });
});

describe('family scale preview', () => {
  it('regenerates 50-900 from the base 500 color', () => {
    const steps = previewFamilyScale('blue', '#2563eb');
    expect(steps.map((s) => s.step)).toEqual([50, 100, 200, 300, 400, 500, 600, 700, 800, 900]);
    expect(steps.find((s) => s.step === 500)!.value).toBe('#2563eb');
    expect(steps.find((s) => s.step === 500)!.id).toBe('--atom-palette-blue-500');
  });

  it('lightness slider shifts the base before regenerating', () => {
    const darker = shiftHexLightness('#3b82f6', -20);
    expect(darker).not.toBe('#3b82f6');
    const steps = previewFamilyScale('blue', '#3b82f6', -20);
    expect(steps.find((s) => s.step === 500)!.value).toBe(darker);
    expect(shiftHexLightness('16px', -20)).toBe('16px');
  });
});

describe('token edit undo/redo', () => {
  const v = (value: string): PaletteVariable[] => [
    { id: '--atom-palette-blue-500', name: 'Blue 500', category: 'color', value },
  ];

  it('undoes and redoes palette snapshots, clearing redo on new edits', () => {
    let history = emptyPaletteHistory();
    history = pushPaletteHistory(history, v('#111111'));
    const undone = undoPaletteHistory(history, v('#222222'))!;
    expect(undone.variables[0].value).toBe('#111111');
    const redone = redoPaletteHistory(undone.state, undone.variables)!;
    expect(redone.variables[0].value).toBe('#222222');
    const branched = pushPaletteHistory(undone.state, undone.variables);
    expect(branched.future).toEqual([]);
    expect(undoPaletteHistory(emptyPaletteHistory(), v('#000000'))).toBeNull();
  });

  it('recognizes Ctrl/Cmd+Z and Ctrl+Shift+Z / Ctrl+Y only', () => {
    expect(isUndoShortcut({ key: 'z', ctrlKey: true })).toBe(true);
    expect(isUndoShortcut({ key: 'Z', metaKey: true })).toBe(true);
    expect(isUndoShortcut({ key: 'z', ctrlKey: true, shiftKey: true })).toBe(false);
    expect(isUndoShortcut({ key: 'z' })).toBe(false);
    expect(isRedoShortcut({ key: 'Z', ctrlKey: true, shiftKey: true })).toBe(true);
    expect(isRedoShortcut({ key: 'y', ctrlKey: true })).toBe(true);
    expect(isRedoShortcut({ key: 'z', ctrlKey: true })).toBe(false);
  });
});

describe('palette workspace UI contract', () => {
  const read = (rel: string) => fs.readFileSync(path.join(REPO, rel), 'utf-8');

  it('swatch click opens the inspector instead of hover-hidden actions', () => {
    const workspace = read('components/studio/workspace/PaletteManagerWorkspace.tsx');
    expect(workspace).not.toContain('group-hover:opacity-100');
    expect(workspace).toContain('TokenInspector');
    expect(workspace).toContain('setSelectedPaletteId');
  });

  it('inspector shows usage, contrast badges and delete impact', () => {
    const inspector = read('components/studio/palette/TokenInspector.tsx');
    expect(inspector).toContain('componentSites');
    expect(inspector).toContain('contrast');
    expect(inspector).toContain('impactCount');
    expect(inspector).toContain('previewFamilyScale');
  });

  it('add-token modal uses dynamic families, slug ids and duplicate warnings', () => {
    const modal = read('components/studio/modals/PaletteTokenModal.tsx');
    expect(modal).toContain('dynamicFamilyKeys');
    expect(modal).toContain('slugifyPaletteTokenId');
    expect(modal).toContain('isDuplicatePaletteId');
    expect(modal).not.toContain('<option value="neutral">');
  });
});
