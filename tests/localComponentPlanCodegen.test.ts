import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToReactCode } from '../lib/services/planCodegen';

// Local components auto-discovered outside components/ui (e.g.
// src/components/shell/LogsaverShell.tsx) register with their real
// sourcePath, but plan --code imported every component from
// '@/components/ui/<File>' — a module that does not exist for a local
// component, so the generated prototype failed to compile behind a
// validation pass and exit 0.
const REPO = path.resolve(__dirname, '..');
const base = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

function manifestWithLocal(): AtomManifest {
  const template = base.components.find((c) => c.id === 'button')!;
  return {
    ...base,
    components: [
      ...base.components,
      {
        ...template,
        id: 'logsaver-shell',
        name: 'LogsaverShell (logsaver-shell)',
        sourcePath: 'src/components/shell/LogsaverShell.tsx',
        origin: 'local' as const,
        composedOf: ['button'],
        installed: true,
        props: ['title'],
        requiredProps: ['title'],
      },
    ],
  };
}

describe('plan codegen imports local components from their real path', () => {
  it('imports a local component from its sourcePath, package ones from components/ui', () => {
    const code = planToReactCode(
      {
        id: 'shell-demo',
        root: {
          component: 'logsaver-shell',
          props: { title: '로그' },
          children: [{ component: 'button', props: { children: '확인' } }],
        },
      } as never,
      manifestWithLocal(),
    );
    expect(code).toContain(
      "import { LogsaverShell } from '@/src/components/shell/LogsaverShell';",
    );
    expect(code).toContain("import { Button } from '@/components/ui/Button';");
    expect(code).not.toContain('@/components/ui/LogsaverShell');
  });

  it('default-imports a local component that only has a default export', () => {
    const manifest = manifestWithLocal();
    const shell = manifest.components.find((c) => c.id === 'logsaver-shell')!;
    shell.exportKind = 'default';
    const code = planToReactCode(
      {
        id: 'shell-demo',
        root: {
          component: 'logsaver-shell',
          props: { title: '로그' },
          children: [{ component: 'button', props: { children: '확인' } }],
        },
      } as never,
      manifest,
    );
    expect(code).toContain(
      "import LogsaverShell from '@/src/components/shell/LogsaverShell';",
    );
    expect(code).not.toContain('{ LogsaverShell }');
    expect(code).toContain("import { Button } from '@/components/ui/Button';");
  });
});
