// PR #24 Codex P2 fixes: imported fontFamily CSS injection, explicit
// form owner typos detaching controls, Gateway writes through symlinks
// that point outside the project.
import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { INITIAL_PALETTE_VARIABLES } from '../lib/data/studioData';
import { generateThemeSlots, parseThemeJson } from '../lib/services/themeBuilder';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';
import { refreshGatewayManifest, writeGatewayMcpConfig } from '../src/studioGateway';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;
const tempDirs: string[] = [];
afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!;
    if (fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('PR #24 Codex review fixes', () => {
  it('import drops a fontFamily that could inject CSS, keeps a plain list', () => {
    const { colors } = generateThemeSlots('#2563eb', 'minimal', 'light', INITIAL_PALETTE_VARIABLES);
    const bad = parseThemeJson(
      JSON.stringify({
        name: 'Bad', mode: 'light', colors,
        fontFamily: "Inter; } body { display: none",
      }),
      [],
    );
    expect('theme' in bad && bad.theme.fontFamily).toBeFalsy();
    const good = parseThemeJson(
      JSON.stringify({
        name: 'Good', mode: 'light', colors,
        fontFamily: "'Pretendard Variable', sans-serif",
      }),
      [],
    );
    expect('theme' in good && good.theme.fontFamily).toBe("'Pretendard Variable', sans-serif");
  });

  it('a control naming a nonexistent form owner fails validation', () => {
    const { plan, report } = validateCompositionRequest(
      {
        title: '예약',
        root: {
          component: 'container',
          props: { as: 'form', id: 'reserve-form' },
          children: [
            { component: 'input', props: { label: '이름', name: 'name', form: 'reserve-fom', required: true } },
          ],
        },
      },
      manifest,
    );
    expect(plan).toBeNull();
    const err = report.errors.find((e) => e.code === 'unknown-form-owner');
    expect(err?.path).toBe('root.children[0].props.form');
  });

  it('gateway refresh and mcp config refuse symlink destinations outside the project', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-gateway-symlink-'));
    const outside = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-gateway-outside-'));
    tempDirs.push(dir, outside);
    fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
    fs.copyFileSync(path.join(REPO, 'tokens', 'tokens.json'), path.join(dir, 'tokens', 'tokens.json'));
    const outsideManifest = path.join(outside, 'manifest.json');
    fs.writeFileSync(outsideManifest, 'outside\n', 'utf-8');
    fs.symlinkSync(outsideManifest, path.join(dir, 'atom.manifest.json'));
    expect(() => refreshGatewayManifest(dir)).toThrow(/outside the project/);
    expect(fs.readFileSync(outsideManifest, 'utf-8')).toBe('outside\n');

    const outsideMcp = path.join(outside, 'mcp.json');
    fs.writeFileSync(outsideMcp, '{}\n', 'utf-8');
    fs.symlinkSync(outsideMcp, path.join(dir, '.mcp.json'));
    expect(() => writeGatewayMcpConfig(dir)).toThrow(/outside the project/);
    expect(fs.readFileSync(outsideMcp, 'utf-8')).toBe('{}\n');
  });
});
