import { describe, expect, it } from 'vitest';
import { validateTemplate, type ManifestComponent } from '../lib/services/atomManifest';

// Templates are the strict layer (registered ids only), but the names
// people learn elsewhere — `add dialog`, plan token `spacing-4` — used
// to fail here with a bare "unknown/malformed" and no canonical name to
// write instead. Every template error must now point at the fix.
function comp(id: string, over: Partial<ManifestComponent> = {}): ManifestComponent {
  return {
    id,
    name: id,
    category: 'test',
    sourcePath: null,
    installed: true,
    sourceHash: null,
    props: ['variant', 'componentType', 'children'],
    variants: [],
    types: [],
    statuses: [],
    slots: [],
    tokenBindings: {},
    tokenRefs: [],
    tokenValueHash: '',
    figma: { componentSetName: id, variantProperties: { variant: [], type: [] } },
    ...over,
  };
}

const components = [
  comp('container', { slots: ['default'] }),
  comp('modal', { slots: ['default'] }),
  comp('button', { variants: ['primary', 'secondary'], types: ['solid', 'outline'] }),
  comp('card', { slots: ['default', 'header'] }),
];
const tokenIds = ['--atom-space-4', '--atom-color-primary', '--atom-bg-primary', '--atom-text-primary'];

describe('template validation hints', () => {
  it('names the registered id for component and token aliases', () => {
    const errors = validateTemplate(
      {
        id: 'my',
        name: 'My',
        layout: { gapToken: 'spacing-4' },
        root: { component: 'container', children: [{ component: 'dialog' }] },
      },
      components,
      tokenIds,
      'templates/my.template.json'
    );
    const joined = errors.join('\n');
    expect(joined).toContain('unknown component "dialog"; did you mean "modal"?');
    expect(joined).toContain('malformed token reference "spacing-4"');
    expect(joined).toContain('did you mean "--atom-space-4"?');
  });

  it('suggests near names for typos in component, prop, variant, slot and token', () => {
    const errors = validateTemplate(
      {
        id: 'my',
        name: 'My',
        layout: { gapToken: '--atom-space-99' },
        root: {
          component: 'container',
          children: [
            { component: 'buton' },
            { component: 'button', props: { varaint: 'primary', variant: 'primery' } },
            { component: 'card', slots: { hedaer: [] } },
          ],
        },
      },
      components,
      tokenIds,
      'templates/my.template.json'
    );
    const joined = errors.join('\n');
    expect(joined).toContain('unknown component "buton"; did you mean "button"?');
    expect(joined).toContain('unknown prop "varaint"; did you mean "variant"?');
    expect(joined).toContain('unknown variant "primery"; did you mean "primary"?');
    expect(joined).toContain('unknown slot "hedaer"; did you mean "header"?');
    expect(joined).toContain('unknown token "--atom-space-99"; did you mean "--atom-space-4"?');
  });

  it('lists candidates for an ambiguous bare token word instead of guessing', () => {
    const errors = validateTemplate(
      {
        id: 'my',
        name: 'My',
        layout: { gapToken: 'primary' },
        root: { component: 'container' },
      },
      components,
      tokenIds,
      'templates/my.template.json'
    );
    expect(errors.join('\n')).toContain('--atom-color-primary');
    expect(errors.join('\n')).toContain('--atom-bg-primary');
  });

  it('far names get no invented suggestion', () => {
    const errors = validateTemplate(
      {
        id: 'my',
        name: 'My',
        root: { component: 'container', children: [{ component: 'fancy-hero' }] },
      },
      components,
      tokenIds,
      'templates/my.template.json'
    );
    expect(errors.join('\n')).toContain('unknown component "fancy-hero"');
    expect(errors.join('\n')).not.toContain('did you mean');
  });
});
