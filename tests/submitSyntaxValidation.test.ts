import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { submitComponentSpec } from '../lib/services/studioRegistryServer';

const tempDirs: string[] = [];

function createTempProject(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-submit-syntax-'));
  tempDirs.push(dir);
  fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'css'), { recursive: true });
  fs.copyFileSync(
    path.resolve(process.cwd(), 'tokens', 'tokens.json'),
    path.join(dir, 'tokens', 'tokens.json')
  );
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true });
  }
});

const baseSpec = {
  id: 'rating-chip',
  name: 'Rating Chip',
  category: 'Feedback',
  description: '별점 평가 칩',
  types: [{ id: 'soft', name: 'Soft', whenToUse: '상품 카드' }],
  variables: [
    {
      id: 'primary',
      name: 'Primary',
      tokenBindings: { background: '--atom-color-primary-subtle', textColor: '--atom-color-primary' },
    },
  ],
};

describe('submitComponentSpec syntax validation', () => {
  it('refuses componentCode with a syntax error before writing', () => {
    // The named-export check is textual, so `export function RatingChip( {`
    // passed it: submit registered the broken file into the SSOT, barrel
    // and manifest behind a success result, and only the next
    // `atomsystem check` reported the syntax error submit had created.
    const proj = createTempProject();
    const tokensBefore = fs.readFileSync(path.join(proj, 'tokens', 'tokens.json'), 'utf-8');

    const res = submitComponentSpec(proj, {
      ...baseSpec,
      componentCode: 'export function RatingChip( { return <span>broken</span>; }\n',
    });

    expect(res.success).toBe(false);
    expect((res.errors || []).join(' ')).toContain('componentCode');
    expect((res.errors || []).join(' ')).toContain('syntax error');
    expect((res.errors || []).join(' ')).toContain('Nothing was written');
    expect(fs.readFileSync(path.join(proj, 'tokens', 'tokens.json'), 'utf-8')).toBe(tokensBefore);
    expect(fs.existsSync(path.join(proj, 'components', 'ui', 'RatingChip.tsx'))).toBe(false);
  });

  it('refuses customCss with a syntax error before writing', () => {
    // customCss is appended verbatim to css/atom-ui.css; an unclosed
    // block registered behind a success result and check still passed,
    // so the broken rule shipped silently.
    const proj = createTempProject();
    const tokensBefore = fs.readFileSync(path.join(proj, 'tokens', 'tokens.json'), 'utf-8');

    const res = submitComponentSpec(proj, {
      ...baseSpec,
      customCss: '.atom-rating-chip { color: var(--atom-color-primary); ',
    });

    expect(res.success).toBe(false);
    expect((res.errors || []).join(' ')).toContain('customCss');
    expect((res.errors || []).join(' ')).toContain('Nothing was written');
    expect(fs.readFileSync(path.join(proj, 'tokens', 'tokens.json'), 'utf-8')).toBe(tokensBefore);
    expect(fs.existsSync(path.join(proj, 'components', 'ui', 'RatingChip.tsx'))).toBe(false);
  });

  it('still accepts syntactically valid componentCode and customCss', () => {
    const proj = createTempProject();
    const res = submitComponentSpec(proj, {
      ...baseSpec,
      componentCode:
        'export function RatingChip() { return <span className="atom-rating-chip">4.5</span>; }\n',
      customCss: '.atom-rating-chip { color: var(--atom-color-primary); }',
    });
    expect(res.success).toBe(true);
    expect(fs.existsSync(path.join(proj, 'components', 'ui', 'RatingChip.tsx'))).toBe(true);
  });
});
