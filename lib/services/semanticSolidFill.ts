/**
 * Semantic fill for a `solid` type, keyed by variableRole. A custom
 * component's tokenBindings describe the soft surface (tint background,
 * readable text, pale border), so solid cannot reuse them — it fills
 * with the role color and its on-* foreground, like Badge solid.
 * Roles without a fill (outline/ghost/unknown) return undefined and
 * callers fall back to inverting the soft bindings.
 *
 * Browser-safe on purpose: studioEngine (bundled into dist/studio)
 * uses this, while componentScaffold pulls in node:fs.
 */
export function semanticSolidFill(
  role: string | undefined
): { background: string; color: string } | undefined {
  switch (role) {
    case 'primary':
    case 'success':
    case 'warning':
    case 'danger':
    case 'info':
      return {
        background: `--atom-color-${role}`,
        color: `--atom-text-on-${role}`,
      };
    case 'secondary':
      return { background: '--atom-text-primary', color: '--atom-bg-primary' };
    default:
      return undefined;
  }
}
