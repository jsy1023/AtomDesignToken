#!/usr/bin/env node
/**
 * External consumer E2E smoke (1219 Task 2).
 *
 * Repo-internal tests run the CLI from source (tsx src/cli.ts), so they
 * cannot catch a broken published package: missing files in the npm
 * `files` allowlist, a stale/absent dist/cli.js, or a postinstall that
 * fails for real consumers. This script proves the shipped artifact:
 *
 *   build:lib -> npm pack -> install tarball into an isolated temp
 *   React/TypeScript project -> init --no-tailwind -> add components ->
 *   plan --code (dashboard template) -> tsc --noEmit -> esbuild bundle
 *   -> recipe landing-saas --apply -> plan --check --homepage ->
 *   plan --code (React + HTML landmarks) -> tsc -> esbuild ->
 *   check slop / refactor --check / doctor (0 findings)
 *
 * The landing-saas half is the no-slop homepage consumer E2E
 * (1220 Task 6): Tailwind-free, one flow, slop-free homepage.
 *
 * Usage: node scripts/verify-consumer-smoke.mjs [--skip-build] [--keep]
 * Exit 0 = whole flow passed. The temp project is always removed
 * unless --keep is passed (debugging).
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const skipBuild = args.includes('--skip-build');
const keep = args.includes('--keep');

// npm is a .cmd shim on Windows; spawnSync needs a shell for it there.
const NPM = process.platform === 'win32' ? 'npm.cmd' : 'npm';

function run(label, command, cmdArgs, cwd, { shell = false } = {}) {
  console.log(`\n[consumer-smoke] ${label}`);
  const result = spawnSync(command, cmdArgs, {
    cwd,
    encoding: 'utf-8',
    shell,
    timeout: 600_000,
    env: { ...process.env, CI: '1', npm_config_audit: 'false', npm_config_fund: 'false' },
  });
  if (result.status !== 0) {
    throw new Error(
      `${label} failed (exit ${result.status})\n$ ${command} ${cmdArgs.join(' ')}\n${result.stdout ?? ''}\n${result.stderr ?? ''}`,
    );
  }
  return result;
}

function runNpm(label, cmdArgs, cwd) {
  return run(label, NPM, cmdArgs, cwd, { shell: process.platform === 'win32' });
}

function pinnedVersion(range) {
  return String(range).replace(/^[\^~>=<\s]+/, '');
}

const workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-consumer-smoke-'));
try {
  const repoPkg = JSON.parse(fs.readFileSync(path.join(REPO, 'package.json'), 'utf-8'));

  if (!skipBuild) runNpm('build:lib', ['run', 'build:lib'], REPO);

  const pack = runNpm('npm pack', ['pack', '--pack-destination', workDir, '--json'], REPO);
  const tarballName = JSON.parse(pack.stdout)[0].filename;
  const tarball = path.join(workDir, tarballName);
  if (!fs.existsSync(tarball)) throw new Error(`tarball not created: ${tarball}`);

  const consumer = path.join(workDir, 'consumer');
  fs.mkdirSync(consumer, { recursive: true });
  fs.writeFileSync(
    path.join(consumer, 'package.json'),
    JSON.stringify({ name: 'atom-consumer-smoke', private: true, version: '0.0.0' }, null, 2),
  );
  fs.writeFileSync(
    path.join(consumer, 'tsconfig.json'),
    JSON.stringify(
      {
        compilerOptions: {
          target: 'ES2022',
          lib: ['ES2022', 'DOM', 'DOM.Iterable'],
          module: 'ESNext',
          moduleResolution: 'Bundler',
          jsx: 'react-jsx',
          strict: true,
          skipLibCheck: true,
          noEmit: true,
          baseUrl: '.',
          paths: { '@/*': ['./*'] },
        },
        include: ['src', 'components/ui'],
      },
      null,
      2,
    ),
  );

  const react = pinnedVersion(repoPkg.devDependencies.react);
  const reactDom = pinnedVersion(repoPkg.devDependencies['react-dom']);
  runNpm(
    'install tarball + react',
    ['install', '--no-audit', '--no-fund', tarball, `react@${react}`, `react-dom@${reactDom}`],
    consumer,
  );
  runNpm(
    'install dev tools',
    [
      'install', '-D', '--no-audit', '--no-fund',
      `typescript@${pinnedVersion(repoPkg.devDependencies.typescript)}`,
      `@types/react@${pinnedVersion(repoPkg.devDependencies['@types/react'])}`,
      `@types/react-dom@${pinnedVersion(repoPkg.devDependencies['@types/react-dom'])}`,
      `esbuild@${pinnedVersion(repoPkg.dependencies.esbuild)}`,
    ],
    consumer,
  );

  const cli = path.join(consumer, 'node_modules', 'atomsystem', 'dist', 'cli.js');
  if (!fs.existsSync(cli)) throw new Error(`installed package has no dist/cli.js: ${cli}`);
  const runCli = (label, cliArgs) => run(label, process.execPath, [cli, ...cliArgs], consumer);

  const init = runCli('init --no-tailwind', ['init', '--no-browser', '--no-tailwind', '--preset=none']);
  if (!init.stdout.includes('No-Tailwind mode')) {
    throw new Error(`init did not enter no-tailwind mode:\n${init.stdout}`);
  }

  runCli('add button card input badge', ['add', 'button', 'card', 'input', 'badge']);
  for (const file of ['Button.tsx', 'Card.tsx', 'Input.tsx', 'Badge.tsx']) {
    const installed = path.join(consumer, 'components', 'ui', file);
    if (!fs.existsSync(installed)) throw new Error(`add did not install ${file}`);
  }

  let plan = runCli('plan --code dashboard', [
    'plan', '--code', path.join('templates', 'dashboard.template.json'),
  ]);
  // The template may use components beyond the four added above (e.g.
  // container). plan --code must name them with the exact add command on
  // stderr; follow it like a real consumer, then regenerate. Without
  // that warning this step would die later as a bare TS2307.
  const missingMatch = plan.stderr.match(/npx atomsystem add ([\w -]+)/);
  if (missingMatch) {
    const missing = missingMatch[1].trim().split(/\s+/);
    runCli(`add missing (${missing.join(' ')})`, ['add', ...missing]);
    plan = runCli('plan --code dashboard (after add)', [
      'plan', '--code', path.join('templates', 'dashboard.template.json'),
    ]);
    if (/npx atomsystem add/.test(plan.stderr)) {
      throw new Error(`plan --code still reports missing components:\n${plan.stderr}`);
    }
  }
  if (!plan.stdout.includes("from '@/components/ui/")) {
    throw new Error(`plan --code did not emit registered component imports:\n${plan.stdout}`);
  }
  const exportMatch = plan.stdout.match(/export function (\w+)\(\)/);
  if (!exportMatch) throw new Error(`plan --code emitted no component export:\n${plan.stdout}`);
  fs.mkdirSync(path.join(consumer, 'src'), { recursive: true });
  fs.writeFileSync(path.join(consumer, 'src', 'DashboardScreen.tsx'), plan.stdout);
  fs.writeFileSync(
    path.join(consumer, 'src', 'main.tsx'),
    "import { createRoot } from 'react-dom/client';\n" +
      `import { ${exportMatch[1]} } from './DashboardScreen';\n` +
      `createRoot(document.getElementById('root')!).render(<${exportMatch[1]} />);\n`,
  );

  run('tsc --noEmit', process.execPath, [
    path.join(consumer, 'node_modules', 'typescript', 'bin', 'tsc'),
    '--noEmit', '-p', 'tsconfig.json',
  ], consumer);

  // esbuild's bin is a native executable on some platforms, so drive it
  // through its JS API instead of spawning bin/esbuild with node.
  fs.writeFileSync(
    path.join(consumer, 'build.mjs'),
    "import { build } from 'esbuild';\n" +
      "await build({ entryPoints: ['src/main.tsx'], bundle: true, platform: 'browser',\n" +
      "  format: 'iife', jsx: 'automatic', alias: { '@': '.' }, outfile: 'dist/app.js' });\n",
  );
  run('esbuild bundle', process.execPath, ['build.mjs'], consumer);
  const bundleSize = fs.statSync(path.join(consumer, 'dist', 'app.js')).size;
  if (bundleSize === 0) throw new Error('esbuild produced an empty bundle');

  // --- No-slop homepage flow (1220 Task 6) ---
  runCli('recipe landing-saas --apply', ['recipe', 'landing-saas', '--apply']);
  const landingTemplate = path.join('templates', 'landing-saas.template.json');
  if (!fs.existsSync(path.join(consumer, landingTemplate))) {
    throw new Error('recipe landing-saas --apply did not install the template');
  }
  runCli('plan --check --homepage landing-saas', [
    'plan', '--check', '--homepage', landingTemplate,
  ]);

  const homepage = runCli('plan --code landing-saas', ['plan', '--code', landingTemplate]);
  if (/npx atomsystem add/.test(homepage.stderr)) {
    throw new Error(`recipe --apply left components uninstalled:\n${homepage.stderr}`);
  }
  const homepageExport = homepage.stdout.match(/export function (\w+)\(\)/);
  if (!homepageExport) {
    throw new Error(`plan --code landing-saas emitted no component export:\n${homepage.stdout}`);
  }
  fs.writeFileSync(path.join(consumer, 'src', 'HomepageScreen.tsx'), homepage.stdout);
  fs.writeFileSync(
    path.join(consumer, 'src', 'homepage-main.tsx'),
    "import { createRoot } from 'react-dom/client';\n" +
      `import { ${homepageExport[1]} } from './HomepageScreen';\n` +
      `createRoot(document.getElementById('root')!).render(<${homepageExport[1]} />);\n`,
  );

  const homepageHtml = runCli('plan --code landing-saas --format=html', [
    'plan', '--code', '--format=html', landingTemplate,
  ]).stdout;
  const h1Count = (homepageHtml.match(/<h1[ >]/g) ?? []).length;
  if (h1Count !== 1) {
    throw new Error(`homepage HTML must contain exactly one <h1>, found ${h1Count}:\n${homepageHtml}`);
  }
  if (!/<main[ >]/.test(homepageHtml)) throw new Error(`homepage HTML missing <main>:\n${homepageHtml}`);
  if (!/<footer[ >]/.test(homepageHtml)) throw new Error(`homepage HTML missing <footer>:\n${homepageHtml}`);
  if (!homepageHtml.includes('alt=')) throw new Error(`homepage HTML missing alt=:\n${homepageHtml}`);
  if (!homepageHtml.includes('atom-')) throw new Error(`homepage HTML missing atom-* classes:\n${homepageHtml}`);

  run('tsc --noEmit (homepage)', process.execPath, [
    path.join(consumer, 'node_modules', 'typescript', 'bin', 'tsc'),
    '--noEmit', '-p', 'tsconfig.json',
  ], consumer);
  fs.writeFileSync(
    path.join(consumer, 'build-homepage.mjs'),
    "import { build } from 'esbuild';\n" +
      "await build({ entryPoints: ['src/homepage-main.tsx'], bundle: true, platform: 'browser',\n" +
      "  format: 'iife', jsx: 'automatic', alias: { '@': '.' }, outfile: 'dist/homepage.js' });\n",
  );
  run('esbuild bundle (homepage)', process.execPath, ['build-homepage.mjs'], consumer);
  if (fs.statSync(path.join(consumer, 'dist', 'homepage.js')).size === 0) {
    throw new Error('esbuild produced an empty homepage bundle');
  }

  const slop = runCli('check slop --json', ['check', 'slop', '--json']);
  const slopReport = JSON.parse(slop.stdout);
  if (slopReport.errors !== 0 || slopReport.findings.length !== 0) {
    throw new Error(`check slop reported findings in the consumer homepage:\n${slop.stdout}`);
  }
  runCli('refactor src --check', ['refactor', 'src', '--check']);

  const doctor = runCli('doctor --json', ['doctor', '--json']);
  const report = JSON.parse(doctor.stdout);
  if (!report.ok || report.summary.fail !== 0) {
    throw new Error(`doctor reported failures:\n${doctor.stdout}`);
  }

  console.log(
    `\n[consumer-smoke] PASS pack(${tarballName}) -> init --no-tailwind -> add -> plan --code -> tsc -> esbuild(${bundleSize}B) -> landing-saas homepage (recipe --apply -> plan --check --homepage -> plan --code -> tsc/esbuild -> slop/refactor 0) -> doctor(fail 0)`,
  );
} finally {
  if (keep) {
    console.log(`[consumer-smoke] kept temp dir: ${workDir}`);
  } else {
    fs.rmSync(workDir, { recursive: true, force: true });
  }
}
