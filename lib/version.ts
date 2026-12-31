/** Single source of truth for the atomsystem package version.
 * Kept in lib/ (browser-safe, no Node imports) so web pages and
 * src/index.ts share one constant. Keep in sync with package.json
 * (scripts/bump-version.ts updates both). */
export const ATOM_VERSION = '0.25.12';
