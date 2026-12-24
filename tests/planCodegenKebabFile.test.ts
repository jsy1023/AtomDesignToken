import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { createHash } from 'crypto';
import { canonicalStringify, type AtomManifest } from '../lib/services/atomManifest';
import { planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

const REPO = path.resolve(__dirname, '..');
const base = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

/**
 * A designer's own component file is commonly kebab-case
 * (components/ui/metric-badge.tsx, the shadcn convention) or a
 * case-variant of the scaffold name. Auto-discovery registers it and
 * plan validation passes, but React codegen used the file basename as
 * the export name, emitting `import { metric-badge }` and
 * `<metric-badge>` — syntactically invalid JSX behind a success exit.
 * The import path keeps the real file name; the imported identifier is
 * the PascalCase export the scaffold/registration convention uses.
 */
function manifestWith(sourcePath: string): AtomManifest {
  const draft: AtomManifest = {
    ...base,
    components: [
      ...base.components,
      {
        id: 'metric-badge',
        name: 'Metric Badge',
        category: 'Feedback',
        sourcePath,
        installed: true,
        sourceHash: null,
        props: ['variant', 'variable', 'componentType', 'type', 'size', 'status', 'children', 'className'],
        variants: ['default'],
        types: ['standard'],
        statuses: ['default', 'hover', 'active', 'focus', 'disabled'],
        slots: [],
        tokenBindings: {},
        tokenRefs: [],
        tokenValueHash: '',
        planAxes: { variant: true, variable: true, componentType: true, status: true, sizes: ['sm', 'md', 'lg'] },
        figma: { componentSetName: 'MetricBadge', variantProperties: { variant: ['default'], type: ['standard'] } },
      },
    ],
  };
  const { contentHash: _stale, ...body } = draft;
  return {
    ...body,
    contentHash: createHash('sha256').update(canonicalStringify(body)).digest('hex'),
  };
}

describe('plan React codegen for non-PascalCase component files', () => {
  it.each([
    'components/ui/metric-badge.tsx',
    'components/ui/metric_badge.tsx',
    'components/ui/metricbadge.tsx',
    'components/ui/metricBadge.tsx',
  ])('imports the PascalCase export from %s', (sourcePath) => {
    const manifest = manifestWith(sourcePath);
    const result = validateCompositionRequest(
      { id: 't', root: { component: 'metric-badge', props: { children: 'hi' } } },
      manifest,
    );
    expect(result.report.ok, JSON.stringify(result.report.errors)).toBe(true);
    const code = planToReactCode(result.plan!, manifest);
    const fileName = sourcePath.split('/').pop()!.replace(/\.tsx$/, '');
    expect(code).toContain(`import { MetricBadge } from '@/components/ui/${fileName}';`);
    expect(code).toContain('<MetricBadge>hi</MetricBadge>');
    expect(code).not.toContain(`import { ${fileName} }`);
  });

  it('keeps built-in PascalCase files unchanged', () => {
    const result = validateCompositionRequest(
      { id: 't', root: { component: 'button', props: { children: '저장' } } },
      base,
    );
    expect(result.report.ok, JSON.stringify(result.report.errors)).toBe(true);
    const code = planToReactCode(result.plan!, base);
    expect(code).toContain("import { Button } from '@/components/ui/Button';");
    expect(code).toContain('<Button>저장</Button>');
  });
});
