import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';
import { applyThemeById } from '../src/themeFloatingServer';

const cli = path.join(process.cwd(), 'src', 'cli.ts');
const run = (args: string[], cwd: string) =>
  runCli([cli, ...args], { cwd, encoding: 'utf-8', timeout: 20000 });

// Pattern audit (2026-12-20): the manifest and judgment files are shape
// validated, but tokens/tokens.json theme presets were only JSON.parse'd
// and cast. A null preset crashed `theme --list` with a raw TypeError
// stack, a string `presets` listed its character indexes as themes with
// exit 0, and `theme --set=a` on a null preset reported "not found" with
// a did-you-mean of itself. A hand-edited tokens.json must be rejected
// naming the bad field, before anything is written.
function withTokens(doc: unknown, fn: (dir: string, tokensPath: string) => void) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-theme-shape-'));
  try {
    fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
    const tokensPath = path.join(dir, 'tokens', 'tokens.json');
    fs.writeFileSync(tokensPath, JSON.stringify(doc));
    fn(dir, tokensPath);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

describe('CLI theme rejects malformed theme presets instead of crashing', () => {
  it.each([
    [{ theme: { presets: { a: null } } }, 'theme.presets.a'],
    [{ theme: { presets: 'ocean' } }, 'theme.presets'],
    [{ theme: { presets: [{ name: 'A' }] } }, 'theme.presets'],
    [{ theme: 'ocean' }, 'theme'],
    [[], 'object'],
    [{ theme: { presets: { a: { name: 'A', mode: 'sepia' } } } }, 'theme.presets.a.mode'],
    [{ theme: { presets: { a: { name: 3 } } } }, 'theme.presets.a.name'],
    [{ theme: { presets: { a: { name: 'A', tokens: 'x' } } } }, 'theme.presets.a.tokens'],
  ])('--list and --set exit 2 naming the bad field (%s)', (doc, field) => {
    withTokens(doc, (dir, tokensPath) => {
      const before = fs.readFileSync(tokensPath, 'utf-8');
      for (const args of [['theme', '--list'], ['theme', '--set=a']]) {
        const r = run(args, dir);
        expect(r.status, args.join(' ')).toBe(2);
        expect(r.stderr, args.join(' ')).toContain(field as string);
        expect(r.stderr, args.join(' ')).not.toContain('TypeError');
      }
      expect(fs.readFileSync(tokensPath, 'utf-8')).toBe(before);
      expect(fs.existsSync(path.join(dir, 'css'))).toBe(false);
    });
  });

  it('applyThemeById throws naming the field and writes nothing', () => {
    withTokens({ theme: { presets: { a: null } } }, (dir, tokensPath) => {
      const before = fs.readFileSync(tokensPath, 'utf-8');
      expect(() => applyThemeById(dir, 'a')).toThrow('theme.presets.a');
      expect(fs.readFileSync(tokensPath, 'utf-8')).toBe(before);
    });
  });

  it('a well-formed preset still lists and applies', () => {
    withTokens(
      { theme: { activeThemeId: 'a', presets: { a: { name: 'A', mode: 'dark', tokens: {} } } } },
      (dir) => {
        expect(run(['theme', '--list'], dir).status).toBe(0);
        const applied = applyThemeById(dir, 'a');
        expect(applied).toEqual({ id: 'a', name: 'A', mode: 'dark', manifestRefreshed: false, overwrittenSemantic: [], specErrors: [] });
      }
    );
  });
});

// Residual of the same audit: preset *token entries* were not validated.
// tokens.primary = { $value: 123 } crashed compile with a raw
// "(refOrValue || \"\").trim is not a function" and theme --set appended a
// did-you-mean for the very id that exists; a string entry or a numeric
// brandColor was silently ignored while apply claimed success.
describe('CLI theme rejects malformed preset token entries', () => {
  it.each([
    [{ theme: { presets: { a: { name: 'A', tokens: { primary: { $value: 123 } } } } } }, 'theme.presets.a.tokens.primary.$value'],
    [{ theme: { presets: { a: { name: 'A', tokens: { primary: { $value: { nested: 1 } } } } } } }, 'theme.presets.a.tokens.primary.$value'],
    [{ theme: { presets: { a: { name: 'A', tokens: { primary: 'red' } } } } }, 'theme.presets.a.tokens.primary'],
    [{ theme: { presets: { a: { name: 'A', tokens: { primary: null } } } } }, 'theme.presets.a.tokens.primary'],
    [{ theme: { presets: { a: { name: 'A', tokens: { primary: { $value: '#fff', targetVariable: 42 } } } } } }, 'theme.presets.a.tokens.primary.targetVariable'],
    [{ theme: { presets: { a: { name: 'A', brandColor: 42 } } } }, 'theme.presets.a.brandColor'],
    [{ theme: { activeThemeId: 42, presets: { a: { name: 'A' } } } }, 'theme.activeThemeId'],
  ])('--list and --set exit 2 naming the bad field (%s)', (doc, field) => {
    withTokens(doc, (dir, tokensPath) => {
      const before = fs.readFileSync(tokensPath, 'utf-8');
      for (const args of [['theme', '--list'], ['theme', '--set=a']]) {
        const r = run(args, dir);
        expect(r.status, args.join(' ')).toBe(2);
        expect(r.stderr, args.join(' ')).toContain(field as string);
        expect(r.stderr, args.join(' ')).not.toContain('Did you mean');
      }
      expect(fs.readFileSync(tokensPath, 'utf-8')).toBe(before);
    });
  });

  it('an unknown id still gets a did-you-mean', () => {
    withTokens({ theme: { presets: { 'ocean-blue': { name: 'Ocean' } } } }, (dir) => {
      const r = run(['theme', '--set=ocean-blu'], dir);
      expect(r.status).toBe(2);
      expect(r.stderr).toContain('Did you mean "ocean-blue"');
    });
  });
});
