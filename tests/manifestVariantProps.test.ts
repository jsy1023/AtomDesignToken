import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Switch } from '../components/ui/Switch';
import { Checkbox } from '../components/ui/Checkbox';
import { Pagination } from '../components/ui/Pagination';
import { Tabs, TabsList, TabsTrigger } from '../components/ui/Tabs';
import { Tooltip } from '../components/ui/Tooltip';
import { planToReactCode } from '../lib/services/planCodegen';
import type { AtomManifest } from '../lib/services/atomManifest';

const REPO = process.cwd();
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf8'),
) as AtomManifest;

/**
 * Pattern audit (2026-12-19): the manifest registers variants for switch
 * (brand/emerald), checkbox (default/rounded), pagination
 * (default/rounded), tabs (underlined/pills) and tooltip (default/light),
 * plan validation accepts them, and HTML codegen emits the
 * atom-<id>--<variant> class the shipped CSS defines — but the React
 * components have no variant prop at all, so plan React codegen silently
 * dropped the variant and a generated screen lost the styling the plan
 * promised (criteria 1, 2, 3). The scoped token vars those classes set
 * (--atom-switch-emerald-activeBackground etc.) also had no consuming
 * rule in css/base, so even hand-adding the class changed nothing but
 * border-radius in a consumer project.
 */
describe('manifest variant props (switch/checkbox/pagination/tabs/tooltip)', () => {
  it('Switch variant renders the variant class', () => {
    const html = renderToStaticMarkup(
      React.createElement(Switch, { checked: true, variant: 'emerald', 'aria-label': '알림' } as never),
    );
    expect(html).toContain('atom-switch--emerald');
  });

  it('Checkbox variant renders the variant class', () => {
    const html = renderToStaticMarkup(
      React.createElement(Checkbox, { variant: 'rounded', label: '동의' } as never),
    );
    expect(html).toContain('atom-checkbox--rounded');
  });

  it('Pagination variant renders the variant class', () => {
    const html = renderToStaticMarkup(
      React.createElement(Pagination, { totalPages: 3, currentPage: 1, variant: 'rounded' } as never),
    );
    expect(html).toContain('atom-pagination--rounded');
  });

  it('Tabs variant renders the variant class on the root', () => {
    const html = renderToStaticMarkup(
      React.createElement(
        Tabs as never,
        { variant: 'pills', defaultValue: 'a' },
        React.createElement(
          TabsList,
          null,
          React.createElement(TabsTrigger, { value: 'a' }, '전체'),
        ),
      ),
    );
    expect(html).toContain('atom-tabs--pills');
  });

  it('Tooltip variant renders the variant class on the wrapper', () => {
    const html = renderToStaticMarkup(
      React.createElement(
        Tooltip as never,
        { variant: 'light', content: '도움말' },
        React.createElement('button', { type: 'button' }, '버튼'),
      ),
    );
    expect(html).toContain('atom-tooltip--light');
  });

  it('plan React codegen keeps the variant instead of dropping it', () => {
    const code = planToReactCode(
      {
        id: 'variant-props',
        root: { component: 'container', children: [
          { component: 'switch', props: { variant: 'emerald', label: '알림' } },
          { component: 'checkbox', props: { variant: 'rounded', label: '동의' } },
          { component: 'pagination', props: { variant: 'rounded', totalPages: 3, currentPage: 1 } },
          { component: 'tabs', props: { variant: 'pills', children: '전체 / 완료' } },
          { component: 'tooltip', props: { variant: 'light', content: '도움말', children: '버튼' } },
        ] },
      } as never,
      manifest,
    );
    expect(code).toContain('variant="emerald"');
    expect(code).toContain('variant="rounded"');
    expect(code).toContain('variant="pills"');
    expect(code).toContain('variant="light"');
  });

  it('css/base consumes the scoped variant token vars', () => {
    const forms = fs.readFileSync(path.join(REPO, 'css/base/forms.css'), 'utf8');
    const surfaces = fs.readFileSync(path.join(REPO, 'css/base/surfaces.css'), 'utf8');
    expect(forms).toContain('var(--atom-switch-emerald-activeBackground');
    expect(forms).toContain('var(--atom-checkbox-rounded-borderRadius');
    expect(surfaces).toContain('var(--atom-pagination-rounded-borderRadius');
    expect(surfaces).toContain('var(--atom-tabs-pills-activeIndicator');
    expect(surfaces).toContain('var(--atom-tooltip-light-background');
  });
});
