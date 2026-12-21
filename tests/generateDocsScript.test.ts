import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

const REPO = path.resolve(__dirname, '..');

// The four manifest-derived docs each had a renderer and a sync test,
// but no command invoked the renderers together: one manifest
// contentHash change left all four stale and four tests failing with
// no single repair step. Pin the one-command regeneration wiring.
describe('generate-docs script wiring', () => {
  it('renders all four generated docs from their services', () => {
    const script = fs.readFileSync(
      path.join(REPO, 'scripts', 'generate-docs.ts'),
      'utf-8',
    );
    for (const relPath of [
      'docs/component-examples.md',
      'docs/component-token-usage.md',
      'docs/template-gallery.md',
      'docs/token-cleanup.md',
    ]) {
      expect(script).toContain(relPath);
    }
    for (const renderer of [
      'renderComponentExamplesMarkdown',
      'renderComponentTokenUsageMarkdown',
      'renderTemplateGallery',
      'renderTokenCleanupMarkdown',
    ]) {
      expect(script).toContain(renderer);
    }
  });

  it('is exposed as generate:docs and runs inside generate:dist', () => {
    const pkg = JSON.parse(
      fs.readFileSync(path.join(REPO, 'package.json'), 'utf-8'),
    ) as { scripts: Record<string, string> };
    expect(pkg.scripts['generate:docs']).toBe('tsx scripts/generate-docs.ts');
    expect(pkg.scripts['generate:dist']).toContain('scripts/generate-docs.ts');
  });
});
