import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';
import {
  parsePlanChartData,
  parsePlanFooterColumns,
  parsePlanOptions,
  parsePlanTreeData,
} from '../packages/figma-plugin/src/planOptions';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

// Reservation scene (2026-12-23 cycle): a designer assembling a mobile
// booking prototype writes room choices with prices,
// options: "standard:스탠다드 ₩120,000, deluxe:디럭스 ₩180,000". The
// comma separator split each price, so validation rejected the plan
// with a misleading repeats-"000" error; a comma inside a sentence
// label ("q1:네, 가능합니다") instead passed while silently creating
// an extra bogus item. Table cells already escape a literal comma as
// "\,"; the other comma-separated plan spellings (options/items,
// chart data, tree paths, footer columns) now share that escape.
describe('plan comma spellings: escaped comma stays in the label', () => {
  it('parses priced room options as written', () => {
    expect(
      parsePlanOptions('standard:스탠다드 ₩120\\,000, deluxe:디럭스 ₩180\\,000'),
    ).toEqual({
      options: [
        { value: 'standard', label: '스탠다드 ₩120,000' },
        { value: 'deluxe', label: '디럭스 ₩180,000' },
      ],
      error: null,
    });
  });

  it('keeps a sentence comma inside one item and unescapes backslash', () => {
    expect(parsePlanOptions('q1:네\\, 가능합니다, path:C:\\\\temp')).toEqual({
      options: [
        { value: 'q1', label: '네, 가능합니다' },
        { value: 'path', label: 'C:\\temp' },
      ],
      error: null,
    });
  });

  it('still splits unescaped commas and keeps disabled/href spelling', () => {
    expect(
      parsePlanOptions('home:홈:/, disabled:search:검색\\, 필터:/search', 'items', undefined, {
        allowHref: true,
      }),
    ).toEqual({
      options: [
        { value: 'home', label: '홈', href: '/' },
        { value: 'search', label: '검색, 필터', href: '/search', disabled: true },
      ],
      error: null,
    });
  });

  it('applies the same escape to chart, tree, and footer spellings', () => {
    expect(parsePlanChartData('매출\\, 누적:120, 비용:80')).toEqual({
      points: [
        { label: '매출, 누적', value: 120 },
        { label: '비용', value: 80 },
      ],
      error: null,
    });
    expect(parsePlanTreeData('문서\\, 자료 > 예약, README')).toEqual({
      nodes: [
        { id: '문서, 자료', label: '문서, 자료', children: [{ id: '문서, 자료/예약', label: '예약' }] },
        { id: 'README', label: 'README' },
      ],
      error: null,
    });
    expect(parsePlanFooterColumns('제품:기능\\, 요금=/features,가격=/pricing')).toEqual({
      columns: [
        {
          title: '제품',
          links: [
            { label: '기능, 요금', href: '/features' },
            { label: '가격', href: '/pricing' },
          ],
        },
      ],
      error: null,
    });
  });

  it('generates the written prices in React and HTML code', () => {
    const { plan, report } = validateCompositionRequest(
      {
        id: 'reservation',
        root: {
          component: 'container',
          children: [
            {
              component: 'select',
              props: {
                label: '객실',
                options: 'standard:스탠다드 ₩120\\,000, deluxe:디럭스 ₩180\\,000',
                required: true,
              },
            },
          ],
        },
      },
      manifest,
    );
    expect(report.ok, JSON.stringify(report.errors)).toBe(true);
    const react = planToReactCode(plan!, manifest);
    expect(react).toContain('{ value: "standard", label: "스탠다드 ₩120,000" }');
    expect(react).not.toContain('label: "000"');
    const html = planToHtmlCode(plan!, manifest);
    expect(html).toContain('>스탠다드 ₩120,000<');
  });
});
