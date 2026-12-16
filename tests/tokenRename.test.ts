import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { formatTokenRenameLines, planTokenRename } from '../lib/services/tokenRename';

const manifest = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'atom.manifest.json'), 'utf-8'));
const ssot = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'tokens/tokens.json'), 'utf-8'));

describe('token rename dry-run', () => {
  it('reports component/template/SSOT impact for a used token', () => {
    const impact = planTokenRename(manifest, ssot, '--atom-color-primary', '--atom-color-brand');
    expect(impact.safe).toBe(true);
    expect(impact.componentIds.length).toBeGreaterThan(0);
    expect(formatTokenRenameLines(impact).join('\n')).toContain('dry-run');
  });
  it('blocks collisions and unknown tokens', () => {
    expect(planTokenRename(manifest, ssot, '--atom-color-primary', '--atom-color-secondary').safe).toBe(false);
    expect(planTokenRename(manifest, ssot, '--atom-nope', '--atom-new').oldExists).toBe(false);
    expect(planTokenRename(manifest, ssot, '--atom-color-primary', '--atom-color-primary').safe).toBe(false);
  });
});
