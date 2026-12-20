import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Sidebar } from '../components/ui/Sidebar';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

// Pattern audit (Sidebar size): size sm/md/lg is a real prop, plan
// validation accepts it and React codegen emits it, but the component
// never read it — every sidebar rendered at the fixed 260px width, and
// the HTML codegen's atom-sidebar--sm/lg class had no shipped CSS rule.
const manifest = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

const render = (props: Record<string, unknown>) =>
  renderToStaticMarkup(React.createElement(Sidebar, props, '메뉴'));

describe('sidebar size width', () => {
  it('size picks the expanded width, md keeps the 260px default', () => {
    expect(render({ size: 'sm' })).toContain('width:208px');
    expect(render({ size: 'md' })).toContain('width:260px');
    expect(render({})).toContain('width:260px');
    expect(render({ size: 'lg' })).toContain('width:320px');
  });

  it('explicit width wins over size, collapsed still wins over both', () => {
    expect(render({ size: 'lg', width: '20rem' })).toContain('width:20rem');
    expect(render({ size: 'lg', collapsed: true })).toContain('width:72px');
    expect(render({ size: 'sm', collapsed: true, collapsedWidth: '4rem' })).toContain('width:4rem');
  });

  it('plan size survives both codegens and the HTML size class is styled', () => {
    const result = validateCompositionRequest(
      { root: { component: 'sidebar', props: { size: 'lg' } } },
      manifest,
    );
    expect(result.report.ok, JSON.stringify(result.report.errors)).toBe(true);
    expect(planToReactCode(result.plan!, manifest)).toContain('size="lg"');
    expect(planToHtmlCode(result.plan!, manifest)).toContain('atom-sidebar--lg');

    const css = fs.readFileSync(path.join(__dirname, '..', 'css', 'base', 'surfaces.css'), 'utf-8');
    expect(css).toMatch(/\.atom-sidebar\.atom-sidebar--sm\s*\{[^}]*width:\s*208px/);
    expect(css).toMatch(/\.atom-sidebar\.atom-sidebar--md\s*\{[^}]*width:\s*260px/);
    expect(css).toMatch(/\.atom-sidebar\.atom-sidebar--lg\s*\{[^}]*width:\s*320px/);
    const bundle = fs.readFileSync(path.join(__dirname, '..', 'css', 'atom-ui.css'), 'utf-8');
    expect(bundle).toContain('.atom-sidebar.atom-sidebar--lg');
  });
});
