import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

// Codex P2 on PR #25: Cancel only cleared `dirty`, so edited profile
// fields, notification switches, and theme mode stayed on screen with
// the unsaved-changes indicator gone and Save disabled. Cancel must
// restore the last saved snapshot, and every editable field must be
// controlled so the restore is visible.
describe('SettingsPanelBlock cancel restores saved values', () => {
  const source = fs.readFileSync(
    path.join(process.cwd(), 'components/blocks/SettingsPanelBlock.tsx'),
    'utf-8',
  );

  it('cancel restores the saved snapshot instead of only clearing dirty', () => {
    expect(source).toContain('onClick={handleCancel}');
    expect(source).not.toContain('onClick={() => setDirty(false)}');
    for (const restore of [
      'setName(savedState.name)',
      'setEmail(savedState.email)',
      'setRole(savedState.role)',
      'setBio(savedState.bio)',
      'setToggles(savedState.toggles)',
      'setMode(savedState.mode)',
    ]) {
      expect(source).toContain(restore);
    }
    expect(source).toContain('setSavedState({ name, email, role, bio, toggles, mode })');
  });

  it('profile fields are controlled so cancel is visible', () => {
    expect(source).not.toContain('defaultValue=');
    expect(source).toContain('value={email}');
    expect(source).toContain('value={role}');
    expect(source).toContain('value={bio}');
  });
});
