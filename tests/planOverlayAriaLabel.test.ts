// Pattern audit (plan aria-label for overlay surfaces): modal/sheet/
// offcanvas registered aria-label, but command-palette (dialog name
// fixed to the locale default, no React prop, plan rejected it) and
// dropdown-menu (role=menu with no accessible name at all) did not,
// so two palettes/menus on one screen could not be told apart by
// assistive tech (기준 1·5).
import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { planToHtmlCode, planToReactCode, planToVueCode } from '../lib/services/planCodegen';
import { validateCompositionRequest } from '../packages/figma-plugin/src/compositionPlan';
import { CommandPalette } from '../components/ui/CommandPalette';
import { DropdownMenu } from '../components/ui/DropdownMenu';
import type { AtomManifest } from '../lib/services/atomManifest';

const REPO = path.resolve(__dirname, '..');
const manifest = JSON.parse(
  fs.readFileSync(path.join(REPO, 'atom.manifest.json'), 'utf-8'),
) as AtomManifest;

function validPlan() {
  const { plan, report } = validateCompositionRequest({
    id: 'overlay-names-demo',
    name: 'Overlay names demo',
    root: {
      component: 'section',
      props: { 'aria-label': '도구' },
      children: [
        { component: 'command-palette', props: { items: 'open:열기, save:저장', 'aria-label': '파일 명령' } },
        { component: 'dropdown-menu', props: { trigger: '계정', items: 'profile:프로필, logout:로그아웃', 'aria-label': '계정 메뉴' } },
      ],
    },
  }, manifest);
  expect(report.errors).toEqual([]);
  return plan!;
}

describe('plan aria-label names overlay surfaces in every codegen format', () => {
  it('react passes the names through', () => {
    const code = planToReactCode(validPlan(), manifest);
    expect(code).toContain('aria-label="파일 명령"');
    expect(code).toContain('aria-label="계정 메뉴"');
  });

  it.each([
    ['html', planToHtmlCode],
    ['vue', planToVueCode],
  ] as const)('%s puts the names on the dialog and the menu', (_format, emit) => {
    const code = emit(validPlan(), manifest);
    expect(code).toMatch(/role="dialog"[^>]*aria-label="파일 명령"|aria-label="파일 명령"[^>]*role="dialog"/);
    expect(code).toMatch(/role="menu"[^>]*aria-label="계정 메뉴"|aria-label="계정 메뉴"[^>]*role="menu"/);
  });

  it('react CommandPalette dialog takes aria-label over the locale default', () => {
    const html = renderToStaticMarkup(
      React.createElement(CommandPalette, {
        items: [{ id: 'open', label: '열기' }],
        open: true,
        'aria-label': '파일 명령',
      } as never),
    );
    expect(html).toMatch(/role="dialog"[^>]*aria-label="파일 명령"/);
  });

  it('react DropdownMenu menu takes aria-label', () => {
    const html = renderToStaticMarkup(
      React.createElement(DropdownMenu, {
        trigger: '계정',
        items: [{ id: 'profile', label: '프로필' }],
        defaultOpen: true,
        'aria-label': '계정 메뉴',
      } as never),
    );
    expect(html).toMatch(/role="menu"[^>]*aria-label="계정 메뉴"/);
  });
});
