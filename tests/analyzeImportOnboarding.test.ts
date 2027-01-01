import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';

const cli = path.join(process.cwd(), 'src', 'cli.ts');
const run = (args: string[], cwd: string) =>
  runCli([cli, ...args], { cwd, encoding: 'utf-8', timeout: 30000 });

const dirs: string[] = [];
function existingProject(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-analyze-onboard-'));
  dirs.push(dir);
  fs.mkdirSync(path.join(dir, 'src', 'app'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'package.json'), '{"name":"legacy","version":"1.0.0"}\n');
  fs.writeFileSync(
    path.join(dir, 'src', 'app', 'globals.css'),
    '.btn { background: #0057ff; color: #ffffff; }\n',
  );
  fs.writeFileSync(
    path.join(dir, 'src', 'App.tsx'),
    'export const App = () => <button className="btn">예약</button>;\n',
  );
  return dir;
}

afterEach(() => {
  for (const dir of dirs.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
});

// Dogfood 2026-12-31: `analyze --import` is the onboarding path for an
// existing (not yet initialized) project. It registered components and
// the brand theme and reported success, but never linked css/atom-ui.css
// into the global stylesheet (imported components render unstyled) and
// never created an AI instruction file, so the very next `check` failed
// with "generated block missing". Init links the CSS and seeds guides;
// import must leave the project in the same usable state.
describe('analyze --import leaves an existing project usable', () => {
  it('links atom-ui.css into globals.css and creates AGENTS.md so check passes', () => {
    const dir = existingProject();
    const r = run(['analyze', '--import'], dir);
    expect(r.status).toBe(0);
    const globals = fs.readFileSync(path.join(dir, 'src', 'app', 'globals.css'), 'utf-8');
    expect(globals).toContain('@import "../../css/atom-ui.css";');
    expect(globals).toContain('.btn');
    const agents = fs.readFileSync(path.join(dir, 'AGENTS.md'), 'utf-8');
    expect(agents).toContain('BEGIN atomsystem:generated');
    const gate = run(['check'], dir);
    expect(gate.status).toBe(0);
  });

  it('--json reports the CSS link and created instruction file', () => {
    const dir = existingProject();
    const r = run(['analyze', '--import', '--json'], dir);
    expect(r.status).toBe(0);
    const outcome = JSON.parse(r.stdout);
    expect(outcome.ok).toBe(true);
    expect(outcome.cssLink.updatedFiles).toContain('src/app/globals.css');
    expect(outcome.instructionsCreated).toEqual(['AGENTS.md']);
    expect(outcome.filesWritten).toContain('src/app/globals.css');
    expect(outcome.filesWritten).toContain('AGENTS.md');
  });

  it('does not create AGENTS.md when another instruction file already exists', () => {
    const dir = existingProject();
    fs.writeFileSync(path.join(dir, 'CLAUDE.md'), '# My rules\n');
    const r = run(['analyze', '--import'], dir);
    expect(r.status).toBe(0);
    expect(fs.existsSync(path.join(dir, 'AGENTS.md'))).toBe(false);
    expect(fs.readFileSync(path.join(dir, 'CLAUDE.md'), 'utf-8')).toContain(
      'BEGIN atomsystem:generated',
    );
    expect(run(['check'], dir).status).toBe(0);
  });
});
