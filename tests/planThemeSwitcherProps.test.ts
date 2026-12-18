import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import type { AtomManifest } from '../lib/services/atomManifest';
import { planToHtmlCode, planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';

// Pattern audit (plan ThemeSwitcher props): defaultThemeId, label,
// showModeBadge and persistKey are real ThemeSwitcher props, but the
// manifest only registered locale, so a plan rejected them as unknown
// props. A generated screen could not start on a chosen theme, label
// the switcher, hide the light/dark badge, or opt out of localStorage
// persistence — everything reverted to defaults. allowInProduction
// stays unregistered on purpose: the floating editor is local-only.
const manifest = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

const validate = (props: Record<string, unknown>) =>
  validateCompositionRequest({ root: { component: 'theme-switcher', props } }, manifest);

describe('plan theme-switcher props', () => {
  it('initial theme, label, badge toggle and persistence opt-out survive both codegens', () => {
    const result = validate({
      defaultThemeId: 'midnight',
      label: '테마',
      showModeBadge: false,
      persistKey: false,
    });
    expect(result.report.ok, JSON.stringify(result.report.errors)).toBe(true);
    const react = planToReactCode(result.plan!, manifest);
    expect(react).toContain('defaultThemeId="midnight"');
    expect(react).toContain('label="테마"');
    expect(react).toContain('showModeBadge={false}');
    expect(react).toContain('persistKey={false}');
    const html = planToHtmlCode(result.plan!, manifest);
    expect(html).toContain('data-default-theme-id="midnight"');
    expect(html).toContain('data-label="테마"');
    expect(html).toContain('data-show-mode-badge="false"');
    expect(html).toContain('data-persist-key="false"');
  });

  it('a custom persist key survives, and mistyped values are rejected', () => {
    const ok = validate({ persistKey: 'my-app-theme' });
    expect(ok.report.ok, JSON.stringify(ok.report.errors)).toBe(true);
    expect(planToReactCode(ok.plan!, manifest)).toContain('persistKey="my-app-theme"');
    expect(planToHtmlCode(ok.plan!, manifest)).toContain('data-persist-key="my-app-theme"');

    for (const props of [
      { showModeBadge: 'false' },
      { persistKey: true },
      { persistKey: '' },
      { defaultThemeId: 42 },
      { defaultThemeId: '' },
      { label: 42 },
      // Local-only policy: a plan must not unlock the floating editor
      // in production.
      { allowInProduction: true },
    ]) {
      const bad = validate(props);
      expect(bad.report.ok, JSON.stringify(props)).toBe(false);
    }
  });
});
