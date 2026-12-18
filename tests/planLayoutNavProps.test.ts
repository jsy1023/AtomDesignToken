import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

// Pattern audit (plan layout/navigation structure props): Card interactive,
// Container gutters/center, Nav orientation/fluid, Navbar sticky/bordered
// and Sidebar collapsed are real component props, but none were registered
// in the manifest, so a plan rejected them as unknown props. A generated
// screen could not make a card clickable-looking, drop container gutters
// for a full-bleed section, stack a nav vertically, pin the navbar, or
// collapse the sidebar: the layout silently reverted to defaults. The
// landmark components (nav/navbar/sidebar) also had no aria-label, unlike
// breadcrumb/bottom-nav/pagination, so two navs on one screen could not be
// told apart by a screen reader.
const manifest = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

const validate = (component: string, props: Record<string, unknown>) =>
  validateCompositionRequest({ root: { component, props } }, manifest);

describe('plan layout/navigation structure props', () => {
  it('an interactive card and a gutterless uncentered container survive both codegens', () => {
    const card = validate('card', { interactive: true, children: '상품' });
    expect(card.report.ok, JSON.stringify(card.report.errors)).toBe(true);
    expect(planToReactCode(card.plan!, manifest)).toContain('interactive={true}');
    expect(planToHtmlCode(card.plan!, manifest)).toContain('data-interactive="true"');

    const container = validate('container', { gutters: false, center: false, children: '본문' });
    expect(container.report.ok, JSON.stringify(container.report.errors)).toBe(true);
    const react = planToReactCode(container.plan!, manifest);
    expect(react).toContain('gutters={false}');
    expect(react).toContain('center={false}');
    const html = planToHtmlCode(container.plan!, manifest);
    expect(html).toContain('data-gutters="false"');
    expect(html).toContain('data-center="false"');
  });

  it('a vertical fluid nav, sticky borderless navbar and collapsed sidebar keep their shape and names', () => {
    const nav = validate('nav', { orientation: 'vertical', fluid: true, 'aria-label': '설정 메뉴' });
    expect(nav.report.ok, JSON.stringify(nav.report.errors)).toBe(true);
    const navReact = planToReactCode(nav.plan!, manifest);
    expect(navReact).toContain('orientation="vertical"');
    expect(navReact).toContain('fluid={true}');
    expect(navReact).toContain('aria-label="설정 메뉴"');
    const navHtml = planToHtmlCode(nav.plan!, manifest);
    expect(navHtml).toContain('data-orientation="vertical"');
    expect(navHtml).toContain('data-fluid="true"');
    expect(navHtml).toContain('aria-label="설정 메뉴"');

    const navbar = validate('navbar', { sticky: true, bordered: false, 'aria-label': '주 메뉴' });
    expect(navbar.report.ok, JSON.stringify(navbar.report.errors)).toBe(true);
    const barReact = planToReactCode(navbar.plan!, manifest);
    expect(barReact).toContain('sticky={true}');
    expect(barReact).toContain('bordered={false}');
    const barHtml = planToHtmlCode(navbar.plan!, manifest);
    expect(barHtml).toContain('data-sticky="true"');
    expect(barHtml).toContain('data-bordered="false"');
    expect(barHtml).toContain('aria-label="주 메뉴"');

    const sidebar = validate('sidebar', { collapsed: true, 'aria-label': '작업 공간' });
    expect(sidebar.report.ok, JSON.stringify(sidebar.report.errors)).toBe(true);
    expect(planToReactCode(sidebar.plan!, manifest)).toContain('collapsed={true}');
    const sideHtml = planToHtmlCode(sidebar.plan!, manifest);
    expect(sideHtml).toContain('data-collapsed="true"');
    expect(sideHtml).toContain('aria-label="작업 공간"');
  });

  it('rejects unknown orientation and non-boolean structure props', () => {
    expect(validate('nav', { orientation: 'diagonal' }).report.ok).toBe(false);
    expect(validate('card', { interactive: 'true' }).report.ok).toBe(false);
    expect(validate('container', { gutters: 'false' }).report.ok).toBe(false);
    expect(validate('container', { center: 'false' }).report.ok).toBe(false);
    expect(validate('nav', { fluid: 'true' }).report.ok).toBe(false);
    expect(validate('navbar', { sticky: 'true' }).report.ok).toBe(false);
    expect(validate('navbar', { bordered: 'false' }).report.ok).toBe(false);
    expect(validate('sidebar', { collapsed: 'true' }).report.ok).toBe(false);
  });
});
