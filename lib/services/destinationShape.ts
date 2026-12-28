import fs from 'fs';
import path from 'path';

/** Destination paths (relative to cwd) whose existing shape blocks a
 * file install: an ancestor that is not a directory, or a destination
 * that exists but is not a regular file (a symlink to one counts — it is
 * the user's shared file). Without this, a directory at the destination
 * counted as "already exists, kept your file" while the run claimed
 * success, and a regular file at an ancestor crashed with a raw
 * ENOTDIR stack after earlier files were already written. */
export function blockedDestinations(cwd: string, relPaths: string[]): string[] {
  const shapeOf = (abs: string): 'missing' | 'file' | 'directory' | 'other' => {
    try {
      fs.lstatSync(abs);
    } catch {
      return 'missing';
    }
    try {
      const stat = fs.statSync(abs); // follows symlinks; broken links throw
      return stat.isFile() ? 'file' : stat.isDirectory() ? 'directory' : 'other';
    } catch {
      return 'other';
    }
  };
  const blocked: string[] = [];
  for (const rel of relPaths) {
    const parts = rel.split(/[\\/]/);
    let ancestorBlocked = false;
    for (let i = 1; i < parts.length; i += 1) {
      const ancestor = parts.slice(0, i).join(path.sep);
      const shape = shapeOf(path.join(cwd, ancestor));
      if (shape !== 'missing' && shape !== 'directory') {
        blocked.push(`${ancestor} exists but is not a directory`);
        ancestorBlocked = true;
        break;
      }
    }
    if (ancestorBlocked) continue;
    const shape = shapeOf(path.join(cwd, rel));
    if (shape !== 'missing' && shape !== 'file') {
      blocked.push(`${rel} exists but is not a regular file`);
    }
  }
  return [...new Set(blocked)];
}

/** Destination paths whose existing file (or nearest existing ancestor)
 * resolves through a symlink to outside the project root. Writing
 * through such a link would modify a file the project does not own;
 * callers that regenerate project files (manifest, AI guides,
 * .mcp.json) must refuse instead. A symlink that stays inside the
 * project is the user's shared file and remains writable. */
export function destinationsOutsideProject(cwd: string, relPaths: string[]): string[] {
  let realRoot: string;
  try {
    realRoot = fs.realpathSync(cwd);
  } catch {
    return [];
  }
  const inside = (target: string) =>
    target === realRoot || target.startsWith(`${realRoot}${path.sep}`);
  const outside: string[] = [];
  for (const rel of relPaths) {
    let ancestor = path.join(cwd, rel);
    while (!fs.existsSync(ancestor) && ancestor !== cwd) {
      const parent = path.dirname(ancestor);
      if (parent === ancestor) break;
      ancestor = parent;
    }
    try {
      if (!inside(fs.realpathSync(ancestor))) {
        outside.push(`${rel} resolves through a symlink to outside the project`);
      }
    } catch {
      // Broken link: blockedDestinations already reports the shape.
    }
  }
  return [...new Set(outside)];
}

/** Outside-project check for install destinations, limited to the
 * ones this run will actually write: every destination under --force,
 * missing ones (a symlinked ancestor directory redirects the create),
 * and `alwaysWrite` ones the caller edits in place (barrel export,
 * guide upsert, global CSS link, config merge). An existing file a
 * keep-existing install leaves untouched may be the user's shared
 * symlink and stays allowed; overwriting or creating through a link
 * out of the project would modify a file the project does not own. */
export function installWriteOutsideProject(
  cwd: string,
  relPaths: string[],
  force = false,
  alwaysWrite: string[] = [],
): string[] {
  const always = new Set(alwaysWrite);
  const writeDests = relPaths.filter(
    (rel) => force || always.has(rel) || !fs.existsSync(path.join(cwd, rel)),
  );
  return destinationsOutsideProject(cwd, writeDests);
}

/** Shape + confinement check for destinations a caller regenerates
 * (compiled CSS, manifest, AI guides, .mcp.json, CI workflow): a
 * directory/file shape problem or a symlink resolving outside the
 * project both refuse the write before anything is touched. */
export function writeBlockedDestinations(cwd: string, relPaths: string[]): string[] {
  return [...new Set([
    ...blockedDestinations(cwd, relPaths),
    ...destinationsOutsideProject(cwd, relPaths),
  ])];
}
