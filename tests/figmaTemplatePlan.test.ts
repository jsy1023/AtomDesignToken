import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  SLOT_EXAMPLE_COMPOSITION_PLAN,
  templatePlanFromManifest,
  templatePlansFromManifest,
  validateCompositionRequest,
} from '../packages/figma-plugin/src/compositionPlan';

const manifest = JSON.parse(readFileSync('atom.manifest.json', 'utf8'));
const uiHtml = readFileSync('packages/figma-plugin/src/ui.html', 'utf8');

describe('manifest templates as starting plans', () => {
  it('embeds a plan body for every template and each validates', () => {
    const plans = templatePlansFromManifest(manifest);
    expect(plans.map((p) => p.id)).toEqual(['ai-chat', 'dashboard', 'landing-devtool', 'landing-editorial', 'landing-saas', 'list-detail', 'login', 'mobile-detail-form', 'mobile-list', 'onboarding-wizard', 'pricing', 'search-results', 'settings']);
    for (const plan of plans) {
      expect(validateCompositionRequest(plan, manifest).report.ok).toBe(true);
    }
  });
  it('loads one template by id and returns null for unknown', () => {
    expect(templatePlanFromManifest(manifest, 'mobile-list')?.root.component).toBe('container');
    expect(templatePlanFromManifest(manifest, 'nope')).toBeNull();
    expect(templatePlansFromManifest(null)).toEqual([]);
  });
  it('slot-aware example validates and ui copy matches core', () => {
    expect(validateCompositionRequest(SLOT_EXAMPLE_COMPOSITION_PLAN, manifest).report.ok).toBe(true);
    const match = uiHtml.match(/const SLOT_EXAMPLE_COMPOSITION_PLAN_JSON = `([\s\S]*?)`;/);
    expect(JSON.parse(match![1])).toEqual(SLOT_EXAMPLE_COMPOSITION_PLAN);
    expect(uiHtml).toContain('planTemplateSelect');
  });
});
