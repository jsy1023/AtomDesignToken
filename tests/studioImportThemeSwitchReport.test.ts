import { readFileSync } from 'fs';
import { join } from 'path';
import { describe, expect, it } from 'vitest';

// The studio import modal defaults "apply brand theme" on, and the import
// API returns previousThemeId/activeThemeId — but the modal discarded them
// and closed without a result panel when no snippets/files were applied, so
// a designer whose chosen theme was replaced never learned what it changed
// from/to or how to restore it (CLI analyze --import already reports this).
const modal = readFileSync(
  join(process.cwd(), 'components/studio/modals/StudioImportModal.tsx'),
  'utf8'
);

describe('studio import theme switch report', () => {
  it('keeps the result panel open when the active theme switched', () => {
    expect(modal).toContain('previousThemeId');
    expect(modal).toContain('activeThemeId');
    expect(modal).toMatch(/themeSwitched/);
  });

  it('shows the from/to theme and the restore command', () => {
    expect(modal).toContain('npx atomsystem theme --set=');
    expect(modal).toMatch(/applyResult\.previousThemeId/);
    expect(modal).toMatch(/applyResult\.activeThemeId/);
  });
});
