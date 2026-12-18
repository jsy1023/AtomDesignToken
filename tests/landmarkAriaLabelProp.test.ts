import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Breadcrumb } from '../components/ui/Breadcrumb';
import { Stepper } from '../components/ui/Stepper';
import { planToReactCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';
import type { AtomManifest } from '../lib/services/atomManifest';

// Every other landmark/control takes the native 'aria-label' prop
// (BottomNav, Pagination, Calendar, ...), and the manifest registers
// 'aria-label' for breadcrumb/stepper, so a plan may set it and codegen
// emits aria-label="...". But Breadcrumb/Stepper alone named the prop
// `ariaLabel`, so the generated JSX did not typecheck against their
// props and a direct aria-label was silently dropped at render — the
// landmark kept its default name no matter what the plan asked for.
describe('Breadcrumb/Stepper aria-label prop spelling', () => {
  it('Breadcrumb renders an explicit aria-label', () => {
    const html = renderToStaticMarkup(
      React.createElement(Breadcrumb, {
        items: [{ label: '홈', href: '/' }, { label: '현재' }],
        'aria-label': '문서 경로',
      } as never),
    );
    expect(html).toContain('aria-label="문서 경로"');
  });

  it('Stepper renders an explicit aria-label', () => {
    const html = renderToStaticMarkup(
      React.createElement(Stepper, {
        steps: ['장바구니', '결제'],
        current: 1,
        'aria-label': '주문 진행',
      } as never),
    );
    expect(html).toContain('aria-label="주문 진행"');
  });

  it('legacy ariaLabel still works as a deprecated alias', () => {
    const crumb = renderToStaticMarkup(
      React.createElement(Breadcrumb, {
        items: [{ label: '홈' }],
        ariaLabel: '옛 이름',
      } as never),
    );
    expect(crumb).toContain('aria-label="옛 이름"');
    const stepper = renderToStaticMarkup(
      React.createElement(Stepper, { steps: ['하나'], current: 0, ariaLabel: '옛 단계' } as never),
    );
    expect(stepper).toContain('aria-label="옛 단계"');
  });

  it('plan aria-label reaches generated Breadcrumb/Stepper code', () => {
    const repo = path.resolve(__dirname, '..');
    const manifest = JSON.parse(
      fs.readFileSync(path.join(repo, 'atom.manifest.json'), 'utf-8'),
    ) as AtomManifest;
    const { plan, report } = validateCompositionRequest(
      {
        root: {
          component: 'container',
          children: [
            {
              component: 'breadcrumb',
              props: { items: '홈:/, 현재', 'aria-label': '문서 경로' },
            },
            {
              component: 'stepper',
              props: { current: 1, 'aria-label': '주문 진행', children: '장바구니 / 결제' },
            },
          ],
        },
      },
      manifest,
    );
    expect(report.ok).toBe(true);
    const code = planToReactCode(plan!, manifest);
    expect(code).toContain('aria-label="문서 경로"');
    expect(code).toContain('aria-label="주문 진행"');
    // The emitted prop must exist on the real components.
    for (const file of ['Breadcrumb.tsx', 'Stepper.tsx']) {
      const src = fs.readFileSync(path.join(repo, 'components/ui', file), 'utf-8');
      expect(src).toContain("'aria-label'?: string");
    }
  });
});
