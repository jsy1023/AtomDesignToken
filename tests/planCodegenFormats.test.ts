// Phase 3: plan -> HTML / Vue codegen. Same validated plan, pure semantic
// .atom-* markup (html) or a Vue 3 SFC wrapping it (vue); no raw values.
import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { planToCode, planToHtmlCode, planToVueCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';
import type { AtomManifest } from '../lib/services/atomManifest';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

function validPlan(request: unknown) {
  const { plan, report } = validateCompositionRequest(request, manifest);
  expect(report.errors).toEqual([]);
  return plan!;
}

const LOGIN = {
  id: 'login-demo',
  name: 'Login demo',
  root: {
    component: 'container',
    props: { as: 'form' },
    layout: { direction: 'vertical', gapToken: '--atom-space-4', paddingToken: '--atom-space-6' },
    children: [
      {
        component: 'input',
        props: {
          label: '이메일', name: 'email', inputType: 'email', required: true,
          placeholder: 'you@example.com', error: '형식이 올바르지 않습니다',
        },
      },
      {
        component: 'select',
        props: { label: '언어', name: 'locale', options: 'ko:한국어, ja:日本語' },
      },
      { component: 'checkbox', props: { label: '로그인 유지', name: 'remember' } },
      { component: 'button', props: { variant: 'primary', buttonType: 'submit', children: '로그인' } },
      { component: 'progress', props: { value: 3, max: 4, 'aria-label': '진행률' } },
      { component: 'tabs', props: { children: '전체 / 진행 중 / 완료' } },
    ],
  },
};

describe('plan -> HTML codegen', () => {
  it('emits semantic elements with .atom-* classes and token vars only', () => {
    const code = planToHtmlCode(validPlan(LOGIN), manifest);
    expect(code).toContain('data-atom-component="container"');
    expect(code).toContain('gap: var(--atom-space-4)');
    expect(code).toContain('flex-direction: column');
    expect(code).toContain('<button class="atom-button atom-btn atom-button--primary atom-btn-primary"');
    expect(code).toContain('type="submit"');
    expect(code).not.toMatch(/#[0-9a-fA-F]{6}\b/);
    expect(code).not.toMatch(/\d+px/);
    expect(code).not.toContain('className');
  });

  it('wires form labels, required, error description and options', () => {
    const code = planToHtmlCode(validPlan(LOGIN), manifest);
    expect(code).toMatch(/<label class="atom-field-label" for="atom-field-1">이메일/);
    expect(code).toContain('id="atom-field-1"');
    expect(code).toContain('type="email"');
    expect(code).toContain('required');
    expect(code).toContain('aria-invalid="true"');
    expect(code).toContain('aria-describedby="atom-field-1-message"');
    expect(code).toContain('id="atom-field-1-message"');
    expect(code).toContain('<option value="ko">한국어</option>');
    expect(code).toContain('<option value="ja">日本語</option>');
    expect(code).toContain('type="checkbox"');
  });

  it('renders progress aria values and tab label lists', () => {
    const code = planToHtmlCode(validPlan(LOGIN), manifest);
    expect(code).toContain('role="progressbar"');
    expect(code).toContain('aria-valuenow="3"');
    expect(code).toContain('aria-valuemax="4"');
    expect(code).toContain('width: 75%');
    expect(code).toContain('role="tablist"');
    expect(code).toContain('aria-selected="true">전체</button>');
    expect(code).toContain('aria-selected="false">완료</button>');
  });

  it('escapes text and attribute content', () => {
    const code = planToHtmlCode(validPlan({
      id: 'x', name: 'x',
      root: { component: 'badge', props: { children: '<script>{{ 1 }}</script>' } },
    }), manifest);
    expect(code).not.toContain('<script>');
    expect(code).toContain('&lt;script&gt;');
    expect(code).toContain('&#123;&#123;');
  });

  it('renders every shipped template without raw values', () => {
    for (const file of fs.readdirSync(path.join(REPO, 'templates'))) {
      if (!file.endsWith('.template.json')) continue;
      const template = JSON.parse(fs.readFileSync(path.join(REPO, 'templates', file), 'utf-8'));
      const code = planToHtmlCode(validPlan(template), manifest);
      expect(code, file).toContain('data-atom-component=');
      expect(code, file).not.toMatch(/#[0-9a-fA-F]{6}\b/);
      expect(code, file).not.toMatch(/\d+px/);
    }
  });
});

describe('plan -> Vue codegen', () => {
  it('wraps the same markup in a Vue 3 SFC', () => {
    const code = planToVueCode(validPlan(LOGIN), manifest);
    expect(code).toContain('<script setup lang="ts">');
    expect(code).toContain('<template>');
    expect(code).toContain('data-atom-component="button"');
    expect(code.trimEnd().endsWith('</template>')).toBe(true);
  });

  it('planToCode dispatches by format', () => {
    const plan = validPlan(LOGIN);
    expect(planToCode(plan, manifest, 'html')).toContain('data-atom-component=');
    expect(planToCode(plan, manifest, 'vue')).toContain('<template>');
    expect(planToCode(plan, manifest, 'react')).toContain("from '@/components/ui/");
  });
});
