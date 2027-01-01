import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  auditTokenContrast,
  contrastRatio,
  pickOnPrimaryColor,
} from '../lib/services/tokenContrast';
import { onPrimaryColor } from '../lib/services/onPrimary';

// A brand import whose primary is a mid-luminance fill (#ff0000) used to
// render gray-900 button labels at 4.46:1 — below AA — even though pure
// black reaches 5.25:1 on the same fill. The on-fill foreground is chosen
// by the system, not the designer, so the pick must reach AA whenever an
// endpoint can; the brand fill itself stays untouched.
describe('on-fill foreground reaches AA on mid-luminance fills', () => {
  it('picks an AA foreground for a pure-red primary', () => {
    const fg = pickOnPrimaryColor('#ff0000');
    expect(contrastRatio(fg, '#ff0000')).toBeGreaterThanOrEqual(4.5);
  });

  it('gallery foreground helper also reaches AA in the narrow band', () => {
    // #777777: white 4.48:1 and #111111 4.22:1 both miss AA; black passes.
    expect(contrastRatio(onPrimaryColor('#777777'), '#777777')).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(pickOnPrimaryColor('#777777'), '#777777')).toBeGreaterThanOrEqual(4.5);
  });

  it('keeps the standard endpoints when they already pass', () => {
    expect(pickOnPrimaryColor('#ffffff')).toBe('#0f172a');
    expect(pickOnPrimaryColor('#000000')).toBe('#ffffff');
    expect(pickOnPrimaryColor('#2563eb')).toBe('#ffffff');
  });

  it('audits an imported red-brand preset as AA on primary', () => {
    const tokens = JSON.parse(
      fs.readFileSync(path.join(process.cwd(), 'tokens/tokens.json'), 'utf-8'),
    );
    tokens.theme.activeThemeId = 'imported-project-theme';
    tokens.theme.presets['imported-project-theme'] = {
      id: 'imported-project-theme',
      brandColor: '#ff0000',
      tokens: {
        primary: { $value: '#ff0000' },
        bgPrimary: { $value: '#ffffff' },
        bgSecondary: { $value: '#f8fafc' },
      },
    };
    const pair = auditTokenContrast(tokens).find(
      (p) => p.foreground === 'text.onPrimary' && p.background === 'primary',
    );
    expect(pair).toBeDefined();
    expect(pair!.aa).toBe(true);
  });
});
