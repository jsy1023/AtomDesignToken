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
