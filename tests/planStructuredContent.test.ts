import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

// Pattern audit (plan content props, round 2): chart/tree/command-palette
// always generated data={[]}/items={[]}, breadcrumb/bottom-nav could only
// take slash labels (no href, no active item), calendar could not name a
// selected day, avatar presence collided with the plan status enum, and
// accordion single/multiple collided with the plan design type. A plan
// validated but the generated screen was an empty shell.
function codeOf(children: unknown[]): string {
  const { plan, report } = validateCompositionRequest(
    { id: 'structured', root: { component: 'container', children } },
    manifest,
  );
  expect(report.ok, JSON.stringify(report.errors)).toBe(true);
  return planToReactCode(plan!, manifest);
}
function htmlOf(children: unknown[]): string {
  const { plan, report } = validateCompositionRequest(
    { id: 'structured', root: { component: 'container', children } },
    manifest,
  );
  expect(report.ok, JSON.stringify(report.errors)).toBe(true);
  return planToHtmlCode(plan!, manifest);
}
const bad = (node: unknown) =>
  validateCompositionRequest(
    { id: 'bad', root: { component: 'container', children: [node] } },
    manifest,
  ).report;

describe('structured content props in plans (round 2)', () => {
  it('registers the new content props in the manifest', () => {
    const propsOf = (id: string) =>
      manifest.components.find((c) => c.id === id)?.props ?? [];
    expect(propsOf('chart')).toEqual(expect.arrayContaining(['data', 'chartType', 'height']));
    expect(propsOf('tree')).toEqual(expect.arrayContaining(['data', 'selectedId']));
    expect(propsOf('command-palette')).toEqual(
      expect.arrayContaining(['items', 'placeholder', 'emptyText']),
    );
    expect(propsOf('breadcrumb')).toContain('items');
    expect(propsOf('bottom-nav')).toEqual(expect.arrayContaining(['items', 'active']));
    expect(propsOf('calendar')).toContain('selected');
    expect(propsOf('avatar')).toContain('presence');
    expect(propsOf('accordion')).toEqual(expect.arrayContaining(['items', 'mode', 'openIds']));
  });

  it('chart data, tree hierarchy and palette items reach the code', () => {
    const code = codeOf([
      { component: 'chart', props: { data: '1월:120, 2월:180', chartType: 'bar', height: 240 } },
      { component: 'tree', props: { data: 'src > components, src > lib, README', selectedId: 'src/lib' } },
      {
        component: 'command-palette',
        props: { items: 'new:새 문서, open:열기', placeholder: '명령 입력', emptyText: '없음' },
      },
    ]);
    expect(code).toContain('data={[{ label: "1월", value: 120 }, { label: "2월", value: 180 }]}');
    expect(code).toContain('type="bar"');
    expect(code).toContain('height={240}');
    expect(code).toContain('"src"');
    expect(code).toContain('selectedId="src/lib"');
    expect(code).toContain('items={[{ id: "new", label: "새 문서" }, { id: "open", label: "열기" }]}');
    expect(code).toContain('placeholder="명령 입력"');
    expect(code).not.toContain('data={[]}');
    expect(code).not.toContain('items={[]}');
  });

  it('breadcrumb hrefs and bottom-nav active item are expressible', () => {
    const code = codeOf([
      { component: 'breadcrumb', props: { items: '홈:/, 설정:/settings, 프로필' } },
      { component: 'bottom-nav', props: { items: 'home:홈, search:검색', active: 'search' } },
    ]);
    expect(code).toContain(
      'items={[{ label: "홈", href: "/" }, { label: "설정", href: "/settings" }, { label: "프로필" }]}',
    );
    expect(code).toContain('items={[{ id: "home", label: "홈" }, { id: "search", label: "검색" }]}');
    expect(code).toContain('defaultValue="search"');
  });

  it('calendar day, avatar presence and accordion mode map off the colliding axes', () => {
    const code = codeOf([
      { component: 'calendar', props: { selected: '2026-12-25' } },
      { component: 'avatar', props: { fallback: '정', presence: 'online' } },
      {
        component: 'accordion',
        props: { items: '배송:2일, 환불:7일', mode: 'multiple', openIds: 'item-1,item-2' },
      },
    ]);
    expect(code).toContain('defaultSelected={new Date("2026-12-25T00:00:00")}');
    expect(code).toContain('status="online"');
    expect(code).toContain('type="multiple"');
    expect(code).toContain('defaultOpenIds={["item-1", "item-2"]}');
  });

  it('html output carries the same structure', () => {
    const html = htmlOf([
      { component: 'chart', props: { data: '1월:120, 2월:180' } },
      { component: 'tree', props: { data: 'src > lib, README' } },
      { component: 'breadcrumb', props: { items: '홈:/, 프로필' } },
      { component: 'bottom-nav', props: { items: 'home:홈, search:검색', active: 'search' } },
      { component: 'calendar', props: { selected: '2026-12-25' } },
    ]);
    expect(html).toContain('1월');
    expect(html).toContain('120');
    expect(html).toContain('lib');
    expect(html).toContain('href="/"');
    expect(html).toContain('aria-current="page"');
    expect(html).toContain('2026-12-25');
  });

  it('rejects malformed structured values', () => {
    expect(bad({ component: 'chart', props: { data: '1월:많음' } }).ok).toBe(false);
    expect(bad({ component: 'chart', props: { data: '120' } }).ok).toBe(false);
    expect(bad({ component: 'chart', props: { chartType: 'pie' } }).ok).toBe(false);
    expect(bad({ component: 'tree', props: { data: 'src > , README' } }).ok).toBe(false);
    expect(bad({ component: 'calendar', props: { selected: '2026-02-30' } }).ok).toBe(false);
    expect(bad({ component: 'calendar', props: { selected: '내일' } }).ok).toBe(false);
    expect(bad({ component: 'avatar', props: { presence: 'away' } }).ok).toBe(false);
    expect(bad({ component: 'accordion', props: { items: 'a:b', mode: 'all' } }).ok).toBe(false);
  });
});
