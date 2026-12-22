import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { runCli } from './helpers/runCli';

const cli = path.join(process.cwd(), 'src', 'cli.ts');
const run = (args: string[], cwd: string) => runCli([cli, ...args], { cwd, encoding: 'utf-8' });

// 1220 Task 6 consumer E2E found this: init does not copy the landing
// templates, so the consumer manifest has no landing-saas template and
// `recipe landing-saas --apply` installed 0 components while claiming
// success — plan --code then warned every homepage component was
// missing. Recipe apply must fall back to the packaged manifest.
describe('recipe landing-saas --apply in a fresh consumer', () => {
  it('installs the homepage components, not zero', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-recipe-landing-'));
    try {
      const init = run(['init', '--no-browser', '--no-tailwind', '--preset=none'], dir);
      expect(init.status, init.stdout + init.stderr).toBe(0);

      const apply = run(['recipe', 'landing-saas', '--apply'], dir);
      expect(apply.status, apply.stdout + apply.stderr).toBe(0);
      expect(apply.stdout).not.toContain('컴포넌트 0개');
      // heading/text/eyebrow share Typography.tsx and section/grid/split
      // share Layout.tsx: a fresh apply must install each shared file
      // once, not re-report it as the user's pre-existing file.
      expect(apply.stdout).not.toContain('already exists, kept your file');
      expect(apply.stdout.match(/Component \(Layout\.tsx\)/g)).toHaveLength(1);
      expect(apply.stdout.match(/Component \(Typography\.tsx\)/g)).toHaveLength(1);
      for (const file of ['Typography.tsx', 'Media.tsx', 'Footer.tsx', 'Layout.tsx', 'Navbar.tsx', 'Table.tsx', 'Accordion.tsx', 'Button.tsx']) {
        expect(fs.existsSync(path.join(dir, 'components', 'ui', file)), file).toBe(true);
      }

      const plan = run(['plan', '--code', 'templates/landing-saas.template.json'], dir);
      expect(plan.status, plan.stdout + plan.stderr).toBe(0);
      expect(plan.stderr).not.toContain('아직 설치되지 않은 컴포넌트');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
