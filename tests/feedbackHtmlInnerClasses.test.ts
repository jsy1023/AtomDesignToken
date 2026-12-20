import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

function htmlOf(component: string, props: Record<string, unknown>): string {
  const { plan, report } = validateCompositionRequest(
    { id: 'feedback-html', root: { component: 'container', children: [{ component, props }] } },
    manifest,
  );
  expect(report.ok, JSON.stringify(report.errors)).toBe(true);
  return planToHtmlCode(plan!, manifest);
}

// React Tooltip renders atom-tooltip-wrapper + atom-tooltip-bubble
// atom-tooltip-<position>; Alert renders atom-alert-title +
// atom-alert-body. The HTML codegen emitted a bare tooltip span (no
// bubble styling/positioning at all) and atom-alert-description /
// atom-toast-title / atom-toast-description / atom-offcanvas-title /
// atom-offcanvas-description classes that have no shipped CSS rule, so
// generated HTML feedback surfaces rendered unstyled.
describe('plan HTML feedback surfaces carry their inner atom classes', () => {
  it('tooltip content is a positioned bubble inside the wrapper', () => {
    const html = htmlOf('tooltip', { children: '도움말', content: '자세한 설명', position: 'bottom' });
    expect(html).toContain('atom-tooltip-wrapper');
    expect(html).toContain('<span class="atom-tooltip-bubble atom-tooltip-bottom" role="tooltip">자세한 설명</span>');
    const top = htmlOf('tooltip', { children: '도움말', content: '설명' });
    expect(top).toContain('atom-tooltip-bubble atom-tooltip-top');
  });

  it('alert description uses the shipped alert-body class', () => {
    const html = htmlOf('alert', { title: '점검 안내', description: '오늘 밤 2시부터 점검합니다' });
    expect(html).toContain('<p class="atom-alert-title">점검 안내</p>');
    expect(html).toContain('<p class="atom-alert-body">오늘 밤 2시부터 점검합니다</p>');
    expect(html).not.toContain('atom-alert-description');
  });

  it('toast and offcanvas title/description classes have shipped CSS rules', () => {
    const toast = htmlOf('toast', { title: '저장 완료', description: '변경 사항이 저장됐습니다' });
    expect(toast).toContain('<p class="atom-toast-title">저장 완료</p>');
    expect(toast).toContain('<p class="atom-toast-description">변경 사항이 저장됐습니다</p>');
    const offcanvas = htmlOf('offcanvas', { title: '상세', description: '필터 설명' });
    expect(offcanvas).toContain('<p class="atom-offcanvas-title">상세</p>');
    expect(offcanvas).toContain('<p class="atom-offcanvas-description">필터 설명</p>');

    const surfaces = fs.readFileSync(path.join(REPO, 'css/base/surfaces.css'), 'utf-8');
    const bundle = fs.readFileSync(path.join(REPO, 'css/atom-ui.css'), 'utf-8');
    for (const cls of ['atom-toast-title', 'atom-toast-description', 'atom-offcanvas-title', 'atom-offcanvas-description']) {
      expect(surfaces, cls).toContain(`.${cls} {`);
      expect(bundle, cls).toContain(`.${cls} {`);
    }
  });
});
