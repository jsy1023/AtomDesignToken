import type { AddressInfo } from 'net';
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { startLocalTokenStudio } from '../src/studioServer';
import {
  aiInstructionsStatus,
  refreshAiInstructions,
  renderAiInstructions,
} from '../lib/services/aiInstructions';
import type { AtomManifest } from '../lib/services/atomManifest';

const manifest = JSON.parse(readFileSync('atom.manifest.json', 'utf8')) as AtomManifest;
const servers: ReturnType<typeof startLocalTokenStudio>[] = [];
afterEach(async () => {
  while (servers.length) {
    const s = servers.pop();
    if (s) await new Promise<void>((r) => s.close(() => r()));
  }
});

describe('studio instructions refresh', () => {
  it('status + refresh regenerates stale files, skips missing, preserves hand-written', () => {
    const files = new Map<string, string>([
      ['AGENTS.md', `# mine\n\n${renderAiInstructions(manifest)}\n`],
      ['CLAUDE.md', '# hand-written only\n'],
    ]);
    const read = (f: string) => files.get(f) ?? null;
    const before = aiInstructionsStatus(manifest, read);
    expect(before.find((i) => i.file === 'AGENTS.md')?.inSync).toBe(true);
    expect(before.find((i) => i.file === 'CLAUDE.md')?.inSync).toBe(false);
    expect(before.find((i) => i.file === 'GEMINI.md')?.present).toBe(false);

    const after = refreshAiInstructions(manifest, read, (f, c) => files.set(f, c));
    expect(after.find((i) => i.file === 'CLAUDE.md')).toMatchObject({ inSync: true, updated: true });
    expect(after.find((i) => i.file === 'AGENTS.md')?.updated).toBe(false);
    expect(after.find((i) => i.file === 'GEMINI.md')).toMatchObject({ present: false, updated: false });
    expect(files.get('CLAUDE.md')).toContain('# hand-written only');
    expect(files.has('GEMINI.md')).toBe(false);
  });

  it('GET /api/studio/instructions reports per-file status', async () => {
    const studio = startLocalTokenStudio({ port: 0, cwd: process.cwd() });
    servers.push(studio);
    await new Promise<void>((r) => (studio.listening ? r() : studio.once('listening', () => r())));
    const base = `http://127.0.0.1:${(studio.address() as AddressInfo).port}`;
    const res = await fetch(`${base}/api/studio/instructions`);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.success).toBe(true);
    expect(data.instructions.map((i: { file: string }) => i.file)).toEqual([
      'AGENTS.md', 'CLAUDE.md', '.cursorrules', 'GEMINI.md',
    ]);
    expect(data.manifestContentHash).toMatch(/^[a-f0-9]{64}$/);
  });
});
