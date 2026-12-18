import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { loadProjectRegistry } from '../../lib/services/studioRegistryServer';
import { writeAtomManifest } from '../../lib/services/atomManifest';
import { refreshAiInstructions } from '../../lib/services/aiInstructions';
import type { AtomManifest } from '../../lib/services/atomManifest';
import { nearestName } from '../../packages/figma-plugin/src/nameSuggestion';

export function getPkgRoot(): string {
  try {
    const startDir = typeof __dirname !== 'undefined'
      ? __dirname
      : path.dirname(fileURLToPath(import.meta.url));
    // This module lives in src/commands/ when run via tsx and is bundled
    // into dist/cli.js when published, so a fixed '..' is wrong in one of
    // the two layouts. Walk up to the nearest package.json instead.
    let dir = startDir;
    for (let i = 0; i < 5; i += 1) {
      if (fs.existsSync(path.join(dir, 'package.json'))) return dir;
      const parent = path.dirname(dir);
      if (parent === dir) break;
      dir = parent;
    }
    return path.resolve(startDir, '..');
  } catch {
    return process.cwd();
  }
}

export const PKG_ROOT = getPkgRoot();
export const args = process.argv.slice(2);
export const command = args[0] || 'help';
export const targetName = args[1];

export function copyFileSafe(src: string, dest: string, label: string, opts: { keepExisting?: boolean } = {}): boolean {
  const targetDir = path.dirname(dest);
  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }
  // Installed files belong to the user (they edit the copies in place).
  // Never silently overwrite one; --force is the explicit opt-in.
  if (opts.keepExisting && fs.existsSync(dest)) {
    console.log(`  ↷ ${label} -> ${path.relative(process.cwd(), dest)} (already exists, kept your file; use --force to overwrite)`);
    return false;
  }
  fs.copyFileSync(src, dest);
  console.log(`  ✓ ${label} -> ${path.relative(process.cwd(), dest)}`);
  return true;
}

export function refreshManifest(cwd: string, port?: number, tailwind?: boolean): { manifest: AtomManifest; templateErrors: string[] } {
  const { registry } = loadProjectRegistry(cwd);
  const result = writeAtomManifest(cwd, registry, { ...(port ? { port } : {}), ...(tailwind !== undefined ? { tailwind } : {}) });
  console.log(`  ✓ Manifest (atom.manifest.json) -> ${result.relPath}`);
  result.templateErrors.forEach((err) => console.log(`  ⚠ Template: ${err}`));
  // The generated AI instruction block embeds the manifest hash, so any
  // manifest rewrite (add, block add, token build) stales it. Refresh the
  // instruction files that already exist in the same step, otherwise the
  // documented init -> add -> check flow fails its own check. Missing
  // files are not created here; init seeds them explicitly.
  const updated = refreshAiInstructions(
    result.manifest,
    (file) => {
      const abs = path.join(cwd, file);
      return fs.existsSync(abs) ? fs.readFileSync(abs, 'utf-8') : null;
    },
    (file, content) => fs.writeFileSync(path.join(cwd, file), content),
  ).filter((status) => status.updated);
  updated.forEach((status) => console.log(`  ✓ AI Instructions (${status.file}) -> regenerated block`));
  return { manifest: result.manifest, templateErrors: result.templateErrors };
}

/** Closest registered name by edit distance, for actionable "did you mean" errors. */
export function suggestSimilar(input: string, candidates: string[]): string | null {
  const dist = (a: string, b: string): number => {
    const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
    for (let j = 1; j <= b.length; j++) dp[0][j] = j;
    for (let i = 1; i <= a.length; i++)
      for (let j = 1; j <= b.length; j++)
        dp[i][j] = Math.min(dp[i-1][j]+1, dp[i][j-1]+1, dp[i-1][j-1] + (a[i-1]===b[j-1]?0:1));
    return dp[a.length][b.length];
  };
  let best: string | null = null; let bestD = Infinity;
  for (const c of candidates) { const d = dist(input, c); if (d < bestD) { bestD = d; best = c; } }
  // A suggestion must be closer than half the typed name: "tag" used to
  // suggest "nav" (distance 2 of 3 letters), which sends the user to a
  // component they never asked for.
  return best !== null && bestD <= Math.max(1, Math.floor(input.length / 3)) && bestD * 2 < input.length
    ? best
    : null;
}

/**
 * Unknown names must fail loudly with the canonical name, like `add buton`
 * already does. Silently printing help with exit 0 made typos (`ad`,
 * `chek`) look successful to users, scripts, and AI agents alike.
 */
export function unknownNameError(kind: string, name: string, candidates: string[], usage: string) {
  const near = nearestName(name, candidates);
  console.error(`\n❌ Unknown ${kind} "${name}".${near ? ` Did you mean "${near}"?` : ''}`);
  console.error(`  ↳ ${usage}\n`);
  process.exitCode = 2;
}
