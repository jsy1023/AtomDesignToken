import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToVueCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

// Pattern audit (visible/interactive props dropped in static codegen):
// React Chart honors height, Accordion defaults to single-open,
// Toast shows a close button by default, and CommandPalette renders a
// search input with the plan placeholder. The HTML/Vue emitters dropped
// all four: chart height vanished, every <details> could open at once,
// toast had no dismiss button, and the palette had no search field.
const manifest = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

function htmlVue(root: unknown): string[] {
  const { plan, report } = validateCompositionRequest({ root }, manifest);
  expect(report.ok, JSON.stringify(report.errors)).toBe(true);
  return [planToHtmlCode(plan!, manifest), planToVueCode(plan!, manifest)];
}

describe('plan visible props in HTML/Vue codegen', () => {
  it('chart height survives as the figure height', () => {
    for (const code of htmlVue({
      component: 'chart',
      props: { data: '월:10, 화:20', height: 320, 'aria-label': '주간 방문' },
    })) {
      expect(code).toContain('height:320px');
    }
  });

  it('single-mode accordion details share one name group; multiple does not', () => {
    for (const code of htmlVue({
      component: 'container',
      children: [
        { component: 'accordion', props: { items: '배송:2일, 환불:7일' } },
        { component: 'accordion', props: { items: 'A:1, B:2', mode: 'multiple' } },
      ],
    })) {
      const names = [...code.matchAll(/<details class="atom-accordion-item"(?: name="([^"]+)")?/g)]
        .map((m) => m[1] ?? null);
      expect(names).toHaveLength(4);
      expect(names[0]).toBeTruthy();
      expect(names[1]).toBe(names[0]);
      expect(names[2]).toBeNull();
      expect(names[3]).toBeNull();
    }
  });

  it('toast close button renders by default and with showCloseButton=true, not false', () => {
    for (const props of [{ title: '저장됨' }, { title: '저장됨', showCloseButton: true, locale: 'en' }]) {
      for (const code of htmlVue({ component: 'toast', props })) {
        expect(code).toContain('atom-toast-close');
        expect(code).toContain(props.locale === 'en' ? 'aria-label="Dismiss notification"' : 'aria-label="알림 닫기"');
      }
    }
    for (const code of htmlVue({ component: 'toast', props: { title: '저장됨', showCloseButton: false } })) {
      expect(code).not.toContain('atom-toast-close');
      expect(code).toContain('data-show-close-button="false"');
    }
  });

  it('command palette renders its search input wired to the listbox', () => {
    for (const code of htmlVue({
      component: 'command-palette',
      props: { items: 'open:열기, save:저장', placeholder: '작업 검색' },
    })) {
      expect(code).toContain('class="atom-command-palette-input"');
      expect(code).toContain('placeholder="작업 검색"');
      const controls = /aria-controls="([^"]+)"/.exec(code)?.[1] ?? '';
      expect(controls).toBeTruthy();
      expect(code).toContain(`<ul id="${controls}" class="atom-command-palette-list" role="listbox">`);
    }
    // Locale default placeholder when the plan omits it.
    for (const code of htmlVue({
      component: 'command-palette',
      props: { items: 'open:열기', locale: 'en' },
    })) {
      expect(code).toContain('placeholder="Search commands…"');
    }
  });
});
