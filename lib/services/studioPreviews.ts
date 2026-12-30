import type { AtomManifest, ManifestComponent } from './atomManifest';

/**
 * Studio component preview list: every manifest component with whether a
 * live preview can be rendered from the project files, so the studio UI
 * (and AI tools) can show the full registry instead of guessing which
 * components exist locally. Pure: file resolution is injected.
 */

export interface ComponentPreviewEntry {
  id: string;
  name: string;
  category: string;
  installed: boolean;
  sourcePath: string | null;
  variants: string[];
  types: string[];
  slots: string[];
  figmaComponentSetName: string;
  /** True when a project source file resolves for live preview. */
  previewAvailable: boolean;
  previewRelPath: string | null;
  /** Studio preview-frame URL, null when unavailable. */
  previewUrl: string | null;
}

export interface ComponentPreviewList {
  previews: ComponentPreviewEntry[];
  counts: { total: number; installed: number; previewAvailable: number };
  manifestContentHash: string;
}

export function buildComponentPreviewList(
  manifest: AtomManifest,
  // The resolver gets the whole manifest entry, not just the id: a
  // nested local component or an acronym export cannot be found from
  // the id alone (sourcePath/exportName carry the truth).
  resolvePreview: (component: ManifestComponent) => { relPath: string } | null,
): ComponentPreviewList {
  const previews = manifest.components.map((component) => {
    const resolved = resolvePreview(component);
    return {
      id: component.id,
      name: component.name,
      category: component.category,
      installed: component.installed,
      sourcePath: component.sourcePath,
      variants: component.variants,
      types: component.types,
      slots: component.slots,
      figmaComponentSetName: component.figma.componentSetName,
      previewAvailable: Boolean(resolved),
      previewRelPath: resolved?.relPath ?? null,
      previewUrl: resolved
        ? `/api/studio/preview-frame?component=${encodeURIComponent(component.id)}`
        : null,
    };
  });
  return {
    previews,
    counts: {
      total: previews.length,
      installed: previews.filter((p) => p.installed).length,
      previewAvailable: previews.filter((p) => p.previewAvailable).length,
    },
    manifestContentHash: manifest.contentHash,
  };
}
