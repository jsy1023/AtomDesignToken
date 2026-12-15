#!/usr/bin/env node
// dist/ is build output (not tracked in git). In a fresh git clone it does
// not exist yet, so postinstall must not fail `npm install` there. In the
// published npm package dist/cli.js is always present (prepublishOnly builds
// it), so the real postinstall still runs for consumers.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cli = path.join(root, 'dist', 'cli.js');

if (fs.existsSync(cli)) {
  try {
    execFileSync(process.execPath, [cli, 'postinstall'], { stdio: 'inherit' });
  } catch {
    // Never fail npm install on postinstall.
  }
}
