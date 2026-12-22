import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';

const cli = path.join(process.cwd(), 'src', 'cli.ts');
const run = (args: string[], cwd: string) =>
  runCli([cli, ...args], { cwd, encoding: 'utf-8', timeout: 20000 });

// General inspection (2026-12-22): raw <button>/<input>/... outside
// components/ui break the registered-component rule, and the dry run /
// --fix reported them, but plain `refactor --check` — the CI gate that
// ci init installs — tied raw-html hints to the suggest pass, so a page
// with only a raw <button> passed the gate with 0 patterns. Raw-tag
// detection is deterministic and needs no tokens, unlike arbitrary-hex
// suggestions, so the plain gate must include it.
describe('refactor --check gate includes raw HTML', () => {
  const setup = (content: string) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-refactor-raw-'));
    fs.mkdirSync(path.join(dir, 'app'));
    fs.writeFileSync(path.join(dir, 'app', 'page.tsx'), content);
    return dir;
  };

  it('fails plain --check (no tokens, no --suggest) on a raw button', () => {
    const dir = setup('export const P = () => <button>확인</button>;\n');
    const r = run(['refactor', 'app', '--check', '--json'], dir);
    expect(r.status).toBe(1);
    const parsed = JSON.parse(r.stdout);
    expect(parsed.ok).toBe(false);
    expect(parsed.matches.some((m: { type: string }) => m.type === 'raw-html')).toBe(true);
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('still passes plain --check for registered-component screens', () => {
    const dir = setup(
      "import { Button } from '@/components/ui';\nexport const P = () => <Button>확인</Button>;\n",
    );
    const r = run(['refactor', 'app', '--check'], dir);
    expect(r.status).toBe(0);
    fs.rmSync(dir, { recursive: true, force: true });
  });
});
