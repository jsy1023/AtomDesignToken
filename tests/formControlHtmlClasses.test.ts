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
    { id: 'form-control-html', root: { component: 'container', children: [{ component, props }] } },
    manifest,
  );
  expect(report.ok, JSON.stringify(report.errors)).toBe(true);
  return planToHtmlCode(plan!, manifest);
}

// The React form controls put the shipped CSS class on the actual
// control element (atom-slider-input, atom-date-picker-input,
// atom-switch track + thumb, atom-checkbox + check). The HTML codegen
// put the wrapper class on the native element instead: atom-slider
// (flex container) on the range input, atom-select/atom-combobox
// (position:relative wrapper) on the native <select>,
// atom-date-picker (flex column) on the date input, atom-token-select
// (no shipped rule at all) on the text input, and a bare native
// checkbox for switch with no thumb and no checked fill. Generated
// HTML therefore rendered these controls unstyled or broken.
describe('plan HTML form controls carry their control atom classes', () => {
  it('switch is a track with a thumb and checked state', () => {
    const on = htmlOf('switch', { label: '알림', name: 'notify', defaultChecked: true });
    expect(on).toMatch(/<input class="atom-switch atom-switch-checked"[^>]*type="checkbox"[^>]*checked/);
    expect(on).toContain('<span class="atom-switch-thumb atom-switch-thumb-checked" aria-hidden="true"></span>');
    const off = htmlOf('switch', { label: '알림', name: 'notify' });
    expect(off).toMatch(/<input class="atom-switch atom-switch-unchecked"[^>]*type="checkbox"/);
    expect(off).toContain('<span class="atom-switch-thumb atom-switch-thumb-unchecked" aria-hidden="true"></span>');
  });

  it('checkbox carries the check mark element', () => {
    const html = htmlOf('checkbox', { label: '동의', name: 'agree', defaultChecked: true });
    expect(html).toMatch(/<input class="atom-checkbox"[^>]*type="checkbox"[^>]*checked/);
    expect(html).toContain('<span class="atom-checkbox-check" aria-hidden="true">✓</span>');
  });

  it('slider range input uses the slider-input class', () => {
    const html = htmlOf('slider', { label: '볼륨', name: 'volume', defaultValue: 40, showValue: true });
    expect(html).toMatch(/<input class="atom-slider-input"[^>]*type="range"/);
    expect(html).not.toMatch(/<input class="atom-slider"/);
    expect(html).toContain('<output class="atom-slider-value">40</output>');
  });

  it('select and combobox native selects use the native-select class', () => {
    const select = htmlOf('select', { label: '도시', name: 'city', options: '서울, 부산' });
    expect(select).toMatch(/<select class="atom-select atom-native-select"/);
    const combobox = htmlOf('combobox', { label: '도시', name: 'city', options: '서울, 부산' });
    expect(combobox).toMatch(/<select class="atom-combobox atom-native-select"/);
  });

  it('date-picker and token-select inputs use their input classes', () => {
    const date = htmlOf('date-picker', { label: '시작일', name: 'start', defaultValue: '2026-12-18' });
    expect(date).toMatch(/<input class="atom-date-picker atom-date-picker-input"[^>]*type="date"/);
    const token = htmlOf('token-select', { label: '토큰', name: 'token' });
    // Class order is not the contract (size utilities sit between the
    // wrapper and control classes); the set is: wrapper, input paint,
    // and the trigger compound the variant/type rules key off.
    const tokenInput = token.match(/<input class="([^"]*)"[^>]*type="text"/);
    expect(tokenInput, token).not.toBeNull();
    const tokenClasses = tokenInput![1].split(/\s+/);
    expect(tokenClasses).toContain('atom-token-select');
    expect(tokenClasses).toContain('atom-input');
    expect(tokenClasses).toContain('atom-token-select-trigger');
  });

  it('shipped CSS styles the native switch checkbox and its thumb', () => {
    const css = fs.readFileSync(path.join(REPO, 'css/base/forms.css'), 'utf-8');
    // Native checkbox must not draw its own box inside the pill track,
    // and toggling it (no JS) must move the thumb / fill the track.
    expect(css).toMatch(/\.atom-switch\[type="checkbox"\]\s*\{[^}]*appearance:\s*none/);
    expect(css).toMatch(/\.atom-switch:checked\s*\{[^}]*background:\s*var\(--atom-color-primary\)/);
    expect(css).toMatch(/\.atom-switch:checked \+ \.atom-switch-thumb\s*\{[^}]*translate\(1rem/);
    expect(css).toMatch(/\.atom-checkbox:checked \+ \.atom-checkbox-check/);
  });
});
