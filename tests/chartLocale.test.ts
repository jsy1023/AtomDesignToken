import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Chart } from '../components/ui/Chart';
import { COMPONENT_CONTENT_PROPS } from '../lib/services/atomManifest';

// Pattern audit (component internal strings, round 4): Chart was the last
// component with hardcoded internal text and no locale prop — but unlike
// the others its strings are English ("Loading chart...", "No chart data
// available", "line chart: ..."), so a Korean screen reads English and
// neither KO nor JA projects can change it. Loading/empty states also drop
// the caller's aria-label entirely.
const data = [
  { label: '1월', value: 120 },
  { label: '2월', value: 180 },
];

describe('Chart internal strings follow locale', () => {
  it('summary aria-label is Korean by default and switches with locale', () => {
    const ko = renderToStaticMarkup(React.createElement(Chart, { type: 'line', data } as never));
    expect(ko).toContain('aria-label="선 차트: 1월 120, 2월 180"');
    const en = renderToStaticMarkup(
      React.createElement(Chart, { type: 'bar', data, locale: 'en' } as never),
    );
    expect(en).toContain('aria-label="bar chart: 1월 120, 2월 180"');
    const ja = renderToStaticMarkup(
      React.createElement(Chart, { type: 'area', data, locale: 'ja' } as never),
    );
    expect(ja).toContain('aria-label="エリアチャート: 1월 120, 2월 180"');
  });

  it('loading and empty text follow locale and keep the caller aria-label', () => {
    const loading = renderToStaticMarkup(
      React.createElement(Chart, { data, loading: true, 'aria-label': '월별 매출' } as never),
    );
    expect(loading).toContain('차트 불러오는 중…');
    expect(loading).toContain('aria-label="월별 매출"');
    expect(loading).not.toContain('Loading chart');
    const emptyJa = renderToStaticMarkup(
      React.createElement(Chart, { data: [], locale: 'ja', 'aria-label': '売上' } as never),
    );
    expect(emptyJa).toContain('チャートデータがありません');
    expect(emptyJa).toContain('aria-label="売上"');
    expect(emptyJa).not.toContain('No chart data');
  });

  it('plan manifest exposes chart locale', () => {
    expect(COMPONENT_CONTENT_PROPS.chart).toContain('locale');
  });
});
