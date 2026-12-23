import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  buildAtomManifest,
  validateTemplate,
  type ManifestComponent,
} from '../lib/services/atomManifest';
import { loadProjectRegistry } from '../lib/services/studioRegistryServer';

// A hand-edited templates/*.template.json is untrusted JSON. Shape-wrong
// fields (tokenRefs/children/slots as a string, layout as a string) used
// to crash manifest generation with a raw TypeError stack — or, for
// layout, silently pass — instead of reporting which field is wrong.
function comp(id: string, over: Partial<ManifestComponent> = {}): ManifestComponent {
  return {
    id,
    name: id,
    category: 'test',
    sourcePath: null,
    installed: true,
    sourceHash: null,
    props: ['children'],
    variants: [],
    types: [],
    statuses: [],
    slots: ['default'],
    tokenBindings: {},
    tokenRefs: [],
    tokenValueHash: '',
    figma: { componentSetName: id, variantProperties: { variant: [], type: [] } },
    ...over,
  };
}

const components = [comp('button'), comp('container')];
const tokenIds = ['--atom-color-primary', '--atom-space-4'];

const malformed: Array<[string, unknown, string]> = [
  ['template tokenRefs string', { id: 'x', tokenRefs: '--atom-color-primary', root: { component: 'button' } }, 'x.tokenRefs must be an array'],
  ['node tokenRefs string', { id: 'x', root: { component: 'button', tokenRefs: '--atom-color-primary' } }, 'x.root.tokenRefs must be an array'],
  ['children string', { id: 'x', root: { component: 'container', children: 'hello' } }, 'x.root.children must be an array'],
  ['slot value string', { id: 'x', root: { component: 'container', slots: { default: 'hi' } } }, 'x.root.slots.default must be an array'],
  ['slots array', { id: 'x', root: { component: 'container', slots: [] } }, 'x.root.slots must be an object'],
  ['props array', { id: 'x', root: { component: 'button', props: ['children'] } }, 'x.root.props must be an object'],
  ['template layout string', { id: 'x', layout: 'row', root: { component: 'button' } }, 'x.layout must be an object'],
  ['layout gap color token', { id: 'x', layout: { gapToken: '--atom-color-primary' }, root: { component: 'button' } }, 'gapToken needs a length token'],
  ['node layout string', { id: 'x', root: { component: 'button', layout: 'row' } }, 'x.root.layout must be an object'],
];

describe('template shape validation', () => {
  it.each(malformed)('reports %s instead of crashing or passing', (_label, template, expected) => {
    const errors = validateTemplate(
      template as never,
      components,
      tokenIds,
      'templates/x.template.json'
    );
    expect(errors.join('\n')).toContain(expected);
  });

  it('still accepts a well-shaped template', () => {
    expect(
      validateTemplate(
        {
          id: 'x',
          name: 'X',
          tokenRefs: ['--atom-color-primary'],
          layout: { gapToken: '--atom-space-4' },
          root: {
            component: 'container',
            children: [{ component: 'button', props: { children: 'Go' } }],
          },
        },
        components,
        tokenIds,
        'templates/x.template.json'
      )
    ).toEqual([]);
  });
});

const tempDirs: string[] = [];
afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('manifest build with a malformed template file', () => {
  it('collects template errors instead of throwing', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-template-shape-'));
    tempDirs.push(dir);
    fs.mkdirSync(path.join(dir, 'tokens'), { recursive: true });
    fs.mkdirSync(path.join(dir, 'templates'), { recursive: true });
    fs.copyFileSync(
      path.resolve(process.cwd(), 'tokens', 'tokens.json'),
      path.join(dir, 'tokens', 'tokens.json')
    );
    fs.writeFileSync(
      path.join(dir, 'templates', 'broken.template.json'),
      JSON.stringify({
        id: 'broken',
        name: 42,
        tokenRefs: '--atom-color-primary',
        layout: 'row',
        root: { component: 'button', children: 'hello', slots: { default: 'hi' } },
      }),
      'utf-8'
    );
    const { registry } = loadProjectRegistry(dir);
    const { manifest, templateErrors } = buildAtomManifest(dir, registry);
    const joined = templateErrors.join('\n');
    expect(joined).toContain('broken.tokenRefs must be an array');
    expect(joined).toContain('broken.root.children must be an array');
    // A non-string name must not leak into the manifest contract.
    expect(manifest.templates[0]?.name).toBe('broken');
    expect(manifest.templates[0]?.tokenRefs).not.toContain('--atom-color-primary');
  });
});
