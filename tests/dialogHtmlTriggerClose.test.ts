import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToVueCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

// Pattern audit (dialog trigger/close in static markup): React
// Modal/Sheet/Offcanvas render a trigger Button (aria-haspopup=dialog)
// and a close button by default (showCloseButton=true), but HTML/Vue
// codegen dropped both — the plan trigger label vanished and the
// shipped dialog had no way to open or close it.
const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

function htmlOf(component: string, props: Record<string, unknown>) {
  const { plan, report } = validateCompositionRequest(
    {
      title: 't',
      root: {
        component,
        props,
        children: [{ component: 'text', props: { children: '본문' } }],
      },
    },
    manifest,
  );
  expect(report.errors).toEqual([]);
  return { html: planToHtmlCode(plan!, manifest), vue: planToVueCode(plan!, manifest) };
}

describe('dialog trigger/close in HTML/Vue codegen', () => {
  it.each(['modal', 'sheet', 'offcanvas'])(
    '%s emits its trigger button wired to the dialog id',
    (component) => {
      const { html, vue } = htmlOf(component, { title: '제목', trigger: '열기', id: 'dlg1' });
      for (const out of [html, vue]) {
        expect(out).toContain('aria-haspopup="dialog"');
        expect(out).toContain('aria-controls="dlg1"');
        expect(out).toContain('>열기</button>');
        // Default close button with the locale close label.
        expect(out).toContain(`class="atom-${component}-close"`);
        expect(out).toContain('aria-label="닫기"');
      }
    },
  );

  it('generates a dialog id for aria-controls when the plan has none', () => {
    const { html } = htmlOf('modal', { title: '제목', trigger: '열기' });
    const controls = html.match(/aria-controls="([^"]+)"/)?.[1];
    expect(controls).toBeTruthy();
    expect(html).toContain(`id="${controls}"`);
  });

  it('showCloseButton=false omits the close button; no trigger, no button', () => {
    const { html } = htmlOf('sheet', { title: '제목', showCloseButton: false });
    expect(html).not.toContain('atom-sheet-close');
    expect(html).not.toContain('aria-haspopup');
  });

  it('close label follows locale', () => {
    const { html } = htmlOf('modal', { title: 'Title', trigger: 'Open', locale: 'en' });
    expect(html).toContain('aria-label="Close"');
  });
});
