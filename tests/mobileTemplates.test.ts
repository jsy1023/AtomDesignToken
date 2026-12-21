import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { validateTemplate } from '../lib/services/atomManifest';

const root = process.cwd();
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'atom.manifest.json'), 'utf8'));

function loadTemplate(id: string) {
  return JSON.parse(
    fs.readFileSync(path.join(root, 'templates', `${id}.template.json`), 'utf8')
  );
}

describe('template examples', () => {
  it.each(['mobile-list', 'mobile-detail-form', 'login', 'settings', 'list-detail'])(
    '%s validates against the manifest contract',
    (id) => {
      const template = loadTemplate(id);
      expect(template.id).toBe(id);
      expect(
        validateTemplate(template, manifest.components, manifest.tokens.ids)
      ).toEqual([]);
    }
  );

  it('registers all templates in the manifest with their components', () => {
    const byId = new Map<string, any>(
      manifest.templates.map((t: any) => [t.id, t])
    );
    expect([...byId.keys()].sort()).toEqual([
      'ai-chat',
      'dashboard',
      'landing-devtool',
      'landing-editorial',
      'landing-saas',
      'list-detail',
      'login',
      'mobile-detail-form',
      'mobile-list',
      'onboarding-wizard',
      'pricing',
      'search-results',
      'settings',
    ]);
    expect(byId.get('login').componentRefs).toEqual(
      expect.arrayContaining(['card', 'input', 'checkbox', 'button'])
    );
    expect(byId.get('settings').componentRefs).toEqual(
      expect.arrayContaining(['breadcrumb', 'tabs', 'switch', 'alert'])
    );
    expect(byId.get('list-detail').componentRefs).toEqual(
      expect.arrayContaining(['breadcrumb', 'rating', 'stepper', 'pagination'])
    );
    expect(byId.get('mobile-list').componentRefs).toEqual(
      expect.arrayContaining(['tabs', 'card', 'bottom-nav'])
    );
    expect(byId.get('mobile-detail-form').componentRefs).toEqual(
      expect.arrayContaining(['input', 'select', 'switch', 'sheet', 'bottom-nav'])
    );
  });

  it('rejects a mobile template using an unregistered component', () => {
    const template = loadTemplate('mobile-list');
    template.root.children.push({ component: 'fancy-hero', props: {} });
    const errors = validateTemplate(
      template,
      manifest.components,
      manifest.tokens.ids
    );
    expect(errors.join('\n')).toContain('unknown component "fancy-hero"');
  });
});
