/**
 * Global unsaved-edits tracking for the local studio.
 *
 * The studio edits themes, palette tokens, component bindings and
 * brand settings in memory and only writes them on "save to project".
 * Before this, only theme edits had an unsaved flag, so a designer
 * could tweak palette/component/brand state, close the tab, and lose
 * everything without a warning. The context snapshots the whole
 * editable registry after load/save and compares the live state
 * against that baseline; any divergence is dirty.
 */

export interface StudioEditableSnapshotInput {
  themes: unknown;
  selectedThemeId: string;
  statusTokens: unknown;
  paletteVariables: unknown;
  components: unknown;
  brandConfig: unknown;
}

export function snapshotStudioEditableState(input: StudioEditableSnapshotInput): string {
  return JSON.stringify({
    themes: input.themes,
    selectedThemeId: input.selectedThemeId,
    statusTokens: input.statusTokens,
    paletteVariables: input.paletteVariables,
    components: input.components,
    brandConfig: input.brandConfig,
  });
}

/** Dirty only once a baseline exists (post-load / post-save). */
export function isStudioDirty(baseline: string | null, current: string): boolean {
  return baseline !== null && baseline !== current;
}

export interface SaveShortcutEventLike {
  key: string;
  ctrlKey?: boolean;
  metaKey?: boolean;
  altKey?: boolean;
  shiftKey?: boolean;
}

/** Ctrl+S / Cmd+S (no Alt/Shift variants, which belong to other tools). */
export function isSaveShortcut(event: SaveShortcutEventLike): boolean {
  return (
    (event.ctrlKey === true || event.metaKey === true) &&
    !event.altKey &&
    !event.shiftKey &&
    event.key.toLowerCase() === 's'
  );
}
