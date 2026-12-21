import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Footer } from '../components/ui/Footer';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode, planToVueCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

const COLUMNS = '제품:기능=/features,가격=/pricing; 회사:소개=/about,채용=/careers';

// Homepage noslop brief 1220 Task 2 (third slice): no Footer primitive
// existed, so a homepage plan could not express the brand block, link
// columns, and legal line at all — authors fell back to raw <footer>
// markup with hardcoded grid classes, exactly the off-system markup
// the plan exists to stop.
describe('Footer primitive', () => {
  it('registers footer in the manifest with its content props', () => {
    const footer = manifest.components.find((c) => c.id === 'footer');
    expect(footer, 'footer registered').toBeTruthy();
    expect(footer?.props).toEqual(
      expect.arrayContaining(['brand', 'description', 'columns', 'copyright']),
    );
  });

  it('renders semantic footer with brand, link columns, and legal line', () => {
    const html = renderToStaticMarkup(
      React.createElement(Footer, {
        brand: 'AtomSystem',
        description: '토큰에서 컴포넌트까지',
        columns: [
          { title: '제품', links: [{ label: '기능', href: '/features' }, { label: '가격', href: '/pricing' }] },
          { title: '회사', links: [{ label: '소개', href: '/about' }] },
        ],
        copyright: '© 2026 AtomSystem',
      }),
    );
    expect(html).toMatch(/<footer[^>]*class="[^"]*atom-footer/);
    expect(html).toContain('atom-footer-brand');
    expect(html).toContain('AtomSystem');
    expect(html).toContain('토큰에서 컴포넌트까지');
    expect(html).toMatch(/<nav[^>]*class="[^"]*atom-footer-nav/);
    expect(html).toMatch(/<a[^>]*class="[^"]*atom-footer-link"[^>]*href="\/features"[^>]*>기능<\/a>/);
    expect(html).toContain('© 2026 AtomSystem');
    // Column titles are text, not headings: the page keeps one h1 and
    // the footer must not inject heading levels into the outline.
    expect(html).not.toMatch(/<h[1-6][ >]/);
  });

  it('plan footer validates and generates React/HTML/Vue footer markup', () => {
    const { plan, report } = validateCompositionRequest(
      {
        id: 'home',
        root: {
          component: 'container',
          children: [
            {
              component: 'footer',
              props: {
                brand: 'AtomSystem',
                description: '토큰에서 컴포넌트까지',
                columns: COLUMNS,
                copyright: '© 2026 AtomSystem',
              },
            },
          ],
        },
      },
      manifest,
    );
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);

    const react = planToReactCode(plan!, manifest);
    expect(react).toContain('<Footer');
    expect(react).toContain('brand="AtomSystem"');
    expect(react).toContain('copyright="© 2026 AtomSystem"');
    expect(react).toContain('columns={[');
    expect(react).toContain('title: "제품"');
    expect(react).toContain('{ label: "기능", href: "/features" }');
    // The scalar spelling itself must not leak into generated JSX.
    expect(react).not.toContain('제품:기능=');

    const html = planToHtmlCode(plan!, manifest);
    expect(html).toMatch(/<footer[^>]*class="[^"]*atom-footer/);
    expect(html).toMatch(/<a[^>]*class="[^"]*atom-footer-link"[^>]*href="\/pricing"[^>]*>가격<\/a>/);
    expect(html).toContain('© 2026 AtomSystem');
    expect(html).not.toMatch(/<h[1-6][ >]/);

    const vue = planToVueCode(plan!, manifest);
    expect(vue).toContain('<footer');
    expect(vue).toContain('atom-footer-link');
  });

  it('plan rejects malformed columns and non-string brand/copyright', () => {
    const bad = (props: Record<string, unknown>) =>
      validateCompositionRequest(
        { id: 'bad', root: { component: 'container', children: [{ component: 'footer', props }] } },
        manifest,
      ).report;
    // Group without links, link without href, empty label/href, empty group.
    expect(bad({ columns: '제품' }).ok).toBe(false);
    expect(bad({ columns: '제품:기능' }).ok).toBe(false);
    expect(bad({ columns: '제품:=/features' }).ok).toBe(false);
    expect(bad({ columns: '제품:기능=' }).ok).toBe(false);
    expect(bad({ columns: '제품:기능=/features;' }).ok).toBe(false);
    expect(bad({ columns: 42 }).ok).toBe(false);
    expect(bad({ brand: 42 }).ok).toBe(false);
    expect(bad({ copyright: '' }).ok).toBe(false);
    // Executable schemes must not reach generated anchor hrefs.
    expect(bad({ columns: '제품:기능=javascript:alert(1)' }).ok).toBe(false);
    expect(bad({ columns: '제품:기능=data:text/html;base64,PHNjcmlwdD4=' }).ok).toBe(false);
    expect(bad({ columns: '제품:기능=https://example.com/features' }).ok).toBe(true);
    expect(bad({ brand: 'AtomSystem', columns: COLUMNS }).ok).toBe(true);
  });
});
