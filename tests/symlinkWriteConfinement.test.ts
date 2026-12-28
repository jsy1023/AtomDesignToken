import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { scanAndRefactorDirectory } from '../src/refactorEngine';
import { importAnalyzedProject } from '../src/projectAnalyzer';
import { runCli } from './helpers/runCli';

const cli = path.join(process.cwd(), 'src', 'cli.ts');
const tmp = (prefix: string) => fs.mkdtempSync(path.join(os.tmpdir(), prefix));

// Pattern audit (2026-12-25): studio save/sync learned to refuse
// destinations that resolve through a symlink to outside the project
// (a54e461d), but the two source-rewriting paths still followed links
// silently. `refactor --fix` discovers files by scanning, so a linked
// app/link.tsx rewrote the outside file while the report named only
// the in-project link and exited 0. Studio import's
// applyToSourceFiles had a lexical in-scope guard that a symlink
// inside the target tree bypassed the same way.
describe('source rewrites do not follow symlinks out of the project', () => {
  it('refactor --fix reports the outside link instead of rewriting it', () => {
    const project = tmp('atom-link-project-');
    const outside = tmp('atom-link-outside-');
    fs.mkdirSync(path.join(project, 'app'));
    fs.writeFileSync(path.join(outside, 'evil.tsx'), 'export const c = "#3182f6";\n');
    fs.symlinkSync(path.join(outside, 'evil.tsx'), path.join(project, 'app', 'link.tsx'));
    fs.writeFileSync(path.join(project, 'app', 'page.tsx'), 'export const c = "#3182f6";\n');

    const report = scanAndRefactorDirectory(path.join(project, 'app'), {
      fix: true,
      writeRoot: project,
    });

    expect(fs.readFileSync(path.join(outside, 'evil.tsx'), 'utf-8')).toContain('#3182f6');
    expect(fs.readFileSync(path.join(project, 'app', 'page.tsx'), 'utf-8')).not.toContain('#3182f6');
    expect(report.fixedFiles).toBe(1);
    expect(report.errors.join(' ')).toContain('link.tsx');
    expect(report.errors.join(' ')).toMatch(/outside/);
    fs.rmSync(project, { recursive: true, force: true });
    fs.rmSync(outside, { recursive: true, force: true });
  });

  it('refactor --fix still rewrites a link that stays inside the project', () => {
    const project = tmp('atom-link-project-');
    fs.mkdirSync(path.join(project, 'app'));
    fs.mkdirSync(path.join(project, 'shared'));
    fs.writeFileSync(path.join(project, 'shared', 'chip.tsx'), 'export const c = "#3182f6";\n');
    fs.symlinkSync(path.join(project, 'shared', 'chip.tsx'), path.join(project, 'app', 'chip.tsx'));

    const report = scanAndRefactorDirectory(path.join(project, 'app'), {
      fix: true,
      writeRoot: project,
    });

    expect(fs.readFileSync(path.join(project, 'shared', 'chip.tsx'), 'utf-8')).not.toContain('#3182f6');
    expect(report.errors).toEqual([]);
    fs.rmSync(project, { recursive: true, force: true });
  });

  it('CLI refactor --fix exits 2 and leaves the outside file untouched', () => {
    const project = tmp('atom-link-project-');
    const outside = tmp('atom-link-outside-');
    fs.mkdirSync(path.join(project, 'app'));
    fs.mkdirSync(path.join(project, 'tokens'));
    fs.copyFileSync(
      path.resolve(process.cwd(), 'tokens', 'tokens.json'),
      path.join(project, 'tokens', 'tokens.json'),
    );
    fs.writeFileSync(path.join(outside, 'evil.tsx'), 'export const c = "#3182f6";\n');
    fs.symlinkSync(path.join(outside, 'evil.tsx'), path.join(project, 'app', 'link.tsx'));

    const r = runCli([cli, 'refactor', '--fix', '--json'], {
      cwd: project,
      encoding: 'utf-8',
      timeout: 20000,
    });

    expect(r.status).toBe(2);
    expect(fs.readFileSync(path.join(outside, 'evil.tsx'), 'utf-8')).toContain('#3182f6');
    expect(r.stdout).toContain('link.tsx');
    fs.rmSync(project, { recursive: true, force: true });
    fs.rmSync(outside, { recursive: true, force: true });
  });

  it('studio import applyToSourceFiles refuses a link out of the target tree', () => {
    const studio = tmp('atom-link-studio-');
    const target = tmp('atom-link-target-');
    const outside = tmp('atom-link-outside-');
    fs.mkdirSync(path.join(studio, 'tokens'), { recursive: true });
    fs.copyFileSync(
      path.resolve(process.cwd(), 'tokens', 'tokens.json'),
      path.join(studio, 'tokens', 'tokens.json'),
    );
    fs.mkdirSync(path.join(target, 'src'), { recursive: true });
    const outsideFile = path.join(outside, 'Banner.tsx');
    fs.writeFileSync(
      outsideFile,
      'export const Banner = () => <div className="bg-blue-600" />;\n',
    );
    fs.symlinkSync(outsideFile, path.join(target, 'src', 'Banner.tsx'));

    const result = importAnalyzedProject(studio, {
      confineToProject: true,
      registerToStudio: false,
      targetPath: target,
      applyToSourceFiles: true,
      targetFiles: ['src/Banner.tsx'],
    });

    expect(fs.readFileSync(outsideFile, 'utf-8')).toContain('bg-blue-600');
    expect(result.appliedFiles).toEqual([]);
    expect(result.errors.join(' ')).toContain('Banner.tsx');
    fs.rmSync(studio, { recursive: true, force: true });
    fs.rmSync(target, { recursive: true, force: true });
    fs.rmSync(outside, { recursive: true, force: true });
  });
});
