import fs from 'fs';
import path from 'path';
import { formatDoctorLines, runDoctor } from '../../lib/services/doctor';
import { ensureLocalCssLinked } from '../cssLinker';
import { writeMcpConfig } from '../mcp/tools';
import { installUiComponent } from './add';
import { PKG_ROOT, args, emitJsonCliError } from './context';

/**
 * `atomsystem doctor [--fix] [--json] [--cwd=<path>]`
 *
 * Self-diagnosis for an installed project: SSOT/CSS presence + global
 * CSS link, tsconfig `@/*` alias, manifest/AI-instruction drift,
 * `.mcp.json` wiring, installed-component dependencies, WCAG AA
 * contrast. Read-only by default (exit 1 on any fail); `--fix` applies
 * the mechanical repairs and re-checks, so the exit code reflects what
 * still needs a human (e.g. contrast, which is a design decision).
 */
export function handleDoctor() {
  const cwdArg = args.find((a) => a.startsWith('--cwd='));
  const cwd = cwdArg ? path.resolve(cwdArg.slice('--cwd='.length)) : process.cwd();
  if (!fs.existsSync(cwd) || !fs.statSync(cwd).isDirectory()) {
    emitJsonCliError(`doctor project directory not found: ${cwd}`);
    console.error(`\n❌ doctor project directory not found: ${cwd}\n  ↳ 사용법: npx atomsystem doctor [--fix] [--json] [--cwd=<path>]\n`);
    process.exitCode = 2;
    return;
  }
  const json = args.includes('--json');
  const report = runDoctor(cwd, {
    fix: args.includes('--fix'),
    fixers: {
      pkgRoot: PKG_ROOT,
      linkCss: ensureLocalCssLinked,
      writeMcpConfig,
      // installUiComponent logs each copied file; in --json mode that
      // chatter would corrupt the machine-readable report on stdout.
      installComponent: (dir, id) => {
        if (!json) return installUiComponent(dir, id);
        const log = console.log;
        console.log = () => {};
        try {
          return installUiComponent(dir, id);
        } finally {
          console.log = log;
        }
      },
    },
  });
  if (json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`\n${formatDoctorLines(report).join('\n')}\n`);
  }
  if (!report.ok) process.exitCode = 1;
}
