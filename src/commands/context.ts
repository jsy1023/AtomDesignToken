import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { loadProjectRegistry } from '../../lib/services/studioRegistryServer';
import { writeAtomManifest } from '../../lib/services/atomManifest';
import { AI_INSTRUCTION_TARGETS, refreshAiInstructions } from '../../lib/services/aiInstructions';
import type { AtomManifest } from '../../lib/services/atomManifest';
import { nearestName } from '../../packages/figma-plugin/src/nameSuggestion';
import { blockedDestinations } from '../../lib/services/destinationShape';

export { blockedDestinations };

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

/** inquirer rejects with ExitPromptError when the user Ctrl+C's (or the
 * stdin closes) at a prompt. That is a cancellation, not a crash: callers
 * report it plainly and exit 130 instead of leaking the raw stack. */
export function isPromptCancellation(err: unknown): boolean {
  return err instanceof Error && err.name === 'ExitPromptError';
}

export function reportPromptCancelled(): void {
  console.error('\n취소했어요. 아무것도 쓰지 않았습니다.\n');
  process.exitCode = 130;
}

/** Write a user-named --out file: refuse (returning the reason) when the
 * destination exists but is not a regular file or an ancestor is not a
 * directory, instead of crashing with a raw EISDIR/ENOTDIR stack; a
 * missing parent directory is created. Returns null on success. */
export function writeOutFile(cwd: string, absPath: string, content: string): string | null {
  const rel = path.relative(cwd, absPath);
  if (!rel) return `${absPath} exists but is not a regular file`;
  const blocked = blockedDestinations(cwd, [rel]);
  if (blocked.length > 0) return blocked.join('; ');
  try {
    fs.mkdirSync(path.dirname(absPath), { recursive: true });
    fs.writeFileSync(absPath, content, 'utf-8');
    return null;
  } catch (err: any) {
    return `${absPath}: ${err.message}`;
  }
}

export function copyFileSafe(src: string, dest: string, label: string, opts: { keepExisting?: boolean; seedEmpty?: boolean } = {}): boolean {
  const targetDir = path.dirname(dest);
  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }
  // Installed files belong to the user (they edit the copies in place).
  // Never silently overwrite one; --force is the explicit opt-in. An
  // empty/whitespace-only guide has nothing to preserve, though: keeping
  // it meant init/skill install upserted only the generated registry
  // block and every agent missed the preset rules while checks passed.
  const emptyExisting =
    opts.seedEmpty &&
    fs.existsSync(dest) &&
    fs.statSync(dest).isFile() &&
    fs.readFileSync(dest, 'utf-8').trim() === '';
  if (opts.keepExisting && fs.existsSync(dest) && !emptyExisting) {
    console.log(`  ↷ ${label} -> ${path.relative(process.cwd(), dest)} (already exists, kept your file; use --force to overwrite)`);
    return false;
  }
  fs.copyFileSync(src, dest);
  console.log(`  ✓ ${label} -> ${path.relative(process.cwd(), dest)}`);
  return true;
}

/** Every destination refreshManifest rewrites: the manifest plus each
 * AI guide that already exists (missing guides are not created, and
 * blockedDestinations treats missing as fine). Callers that write
 * their own files first (add, build:tokens, recipe) must include
 * these in their pre-write blockedDestinations check, or a directory
 * at one of them crashes with a raw EISDIR stack after the caller's
 * own writes already landed. */
export const REFRESH_MANIFEST_DESTINATIONS: string[] = [
  'atom.manifest.json',
  ...Object.values(AI_INSTRUCTION_TARGETS),
];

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
