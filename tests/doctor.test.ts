import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { runDoctorChecks } from '../lib/services/doctor';
import { runCli as spawnTsx } from './helpers/runCli';

const REPO = path.resolve(__dirname, '..');

function runCli(cwd: string, args: string[]) {
  return spawnTsx([path.join(REPO, 'src/cli.ts'), ...args], {
    cwd,
    encoding: 'utf-8',
    timeout: 120_000,
  });
}

/** A project where every doctor check is broken in a fixable way. */
function brokenProject(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-doctor-'));
  fs.mkdirSync(path.join(dir, 'app'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'app', 'globals.css'), 'body { margin: 0; }\n');
  fs.writeFileSync(
    path.join(dir, 'tsconfig.json'),
    '{\n  // user comment\n  "compilerOptions": { "strict": true, },\n}\n',
  );
  // TokenSelect also imports lucide-react; declare it so every broken
  // check here stays mechanically fixable (doctor never installs packages).
  fs.writeFileSync(
    path.join(dir, 'package.json'),
    JSON.stringify({ name: 'app', dependencies: { react: '^19.0.0', 'lucide-react': '^1.0.0' } }),
  );
  // TokenSelect imports Input + Badge siblings; neither is installed.
  fs.mkdirSync(path.join(dir, 'components', 'ui'), { recursive: true });
  fs.copyFileSync(
    path.join(REPO, 'components', 'ui', 'TokenSelect.tsx'),
    path.join(dir, 'components', 'ui', 'TokenSelect.tsx'),
  );
  return dir;
}

describe('atomsystem doctor', () => {
  it('reports all six checks on a broken project without writing anything', () => {
    const dir = brokenProject();
    const checks = Object.fromEntries(runDoctorChecks(dir).map((c) => [c.id, c]));
    expect(checks['tokens-css'].status).toBe('fail');
    expect(checks['tsconfig-alias'].status).toBe('warn');
    expect(checks['manifest-drift'].status).toBe('fail');
    expect(checks['mcp-config'].status).toBe('warn');
    expect(checks['component-deps'].status).toBe('fail');
    expect(checks['component-deps'].detail).toContain('token-select');
    expect(checks['contrast'].status).toBe('fail');
    // Read-only: doctor must not create the files it complains about.
    expect(fs.existsSync(path.join(dir, 'atom.manifest.json'))).toBe(false);
    expect(fs.existsSync(path.join(dir, '.mcp.json'))).toBe(false);
    expect(fs.existsSync(path.join(dir, 'tokens'))).toBe(false);
  });

  it('--fix repairs the mechanical problems and re-checks clean', () => {
    const dir = brokenProject();
    const fix = runCli(dir, ['doctor', '--fix']);
    expect(fix.status, fix.stdout + fix.stderr).toBe(0);
    expect(fix.stdout).toContain('doctor 통과');

    expect(fs.existsSync(path.join(dir, 'tokens', 'tokens.json'))).toBe(true);
    expect(fs.existsSync(path.join(dir, 'css', 'atom-ui.css'))).toBe(true);
    expect(fs.readFileSync(path.join(dir, 'app', 'globals.css'), 'utf-8')).toContain('atom-ui.css');
    const tsconfigText = fs.readFileSync(path.join(dir, 'tsconfig.json'), 'utf-8');
    // Adding the alias must not delete the user's tsconfig comments.
    expect(tsconfigText).toContain('// user comment');
    const tsconfig = JSON.parse(
      tsconfigText.replace(/\/\/[^\n]*/g, '').replace(/,\s*([}\]])/g, '$1'),
    );
    expect(tsconfig.compilerOptions.strict).toBe(true);
    expect(tsconfig.compilerOptions.paths['@/*']).toEqual(['./*']);
    expect(fs.existsSync(path.join(dir, 'components', 'ui', 'Input.tsx'))).toBe(true);
    expect(fs.existsSync(path.join(dir, 'components', 'ui', 'Badge.tsx'))).toBe(true);
    const mcp = JSON.parse(fs.readFileSync(path.join(dir, '.mcp.json'), 'utf-8'));
    expect(mcp.mcpServers.atomsystem.args).toContain('mcp');
    expect(fs.readFileSync(path.join(dir, 'AGENTS.md'), 'utf-8')).toContain('atomsystem:generated');

    const json = runCli(dir, ['doctor', '--json']);
    expect(json.status, json.stderr).toBe(0);
    const report = JSON.parse(json.stdout);
    expect(report.ok).toBe(true);
    expect(report.checks).toHaveLength(6);
    expect(report.summary.fail).toBe(0);
  }, 180_000);

  it('--fix never overwrites a malformed .mcp.json or auto-fixes contrast', () => {
    const dir = brokenProject();
    fs.writeFileSync(path.join(dir, '.mcp.json'), '{ not json');
    // A mid-tone primary fill (purple.500) fails AA with both white and
    // dark on-primary text. (Text roles and accent text are AA-adjusted
    // at compile time, so a preset text color equal to its background no
    // longer renders unreadable; the fill pair is the remaining
    // unfixable-by-emission contrast failure doctor must report.)
    fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
    const tokens = JSON.parse(fs.readFileSync(path.join(REPO, 'tokens', 'tokens.json'), 'utf-8'));
    const activePreset = tokens.theme.presets[tokens.theme.activeThemeId];
    activePreset.tokens.primary.$value = '{palette.color.purple.500}';
    fs.writeFileSync(path.join(dir, 'tokens', 'tokens.json'), JSON.stringify(tokens));

    const fix = runCli(dir, ['doctor', '--fix', '--json']);
    expect(fix.status).toBe(1);
    const report = JSON.parse(fix.stdout);
    const byId = Object.fromEntries(report.checks.map((c: { id: string }) => [c.id, c]));
    expect(byId['mcp-config'].status).toBe('fail');
    expect(byId['contrast'].status).toBe('fail');
    expect(byId['contrast'].fixable).toBe(false);
    expect(fs.readFileSync(path.join(dir, '.mcp.json'), 'utf-8')).toBe('{ not json');
    // The user's token edit is untouched.
    const after = JSON.parse(fs.readFileSync(path.join(dir, 'tokens', 'tokens.json'), 'utf-8'));
    const afterPreset = after.theme.presets[after.theme.activeThemeId];
    expect(afterPreset.tokens.primary.$value).toBe('{palette.color.purple.500}');
  }, 180_000);
});
