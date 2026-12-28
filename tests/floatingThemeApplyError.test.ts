import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

const REPO = path.resolve(__dirname, '..');
const read = (rel: string) => fs.readFileSync(path.join(REPO, rel), 'utf-8');

// The floating theme editor writes the chosen theme into tokens.json and
// recompiles css/atom-ui.css. The injected widget used to repaint the page
// and rename its button optimistically, then fire the POST without looking
// at the result: a rejected save (broken SSOT, blocked write, server down)
// left the designer looking at a theme that was never saved. The standalone
// floating page had the same hole on network errors (status stuck on
// "적용 중...") and on theme-list load failure (badge stuck on "loading...").
describe('floating theme apply failure is visible', () => {
  const src = read('src/themeFloatingServer.ts');
  const inject = src.slice(src.indexOf('function getFloatingInjectScript'), src.indexOf('function getFloatingWidgetHtml'));
  const page = src.slice(src.indexOf('function getFloatingWidgetHtml'), src.indexOf('export function startFloatingThemeServer'));

  it('injected widget checks the POST result instead of fire-and-forget', () => {
    expect(inject).toContain("fetch(BASE + '/api/theme'");
    expect(inject).toContain('out.success');
    expect(inject).toContain('.catch(');
  });

  it('injected widget rolls the optimistic repaint back on failure', () => {
    expect(inject).toContain('applyCss(prev)');
    expect(inject).toContain('저장 실패');
  });

  it('injected widget reports a theme-list load failure', () => {
    expect(inject).toContain('테마 목록을 불러오지 못했습니다');
  });

  it('floating page catches network errors when applying a theme', () => {
    expect(page).toContain('try {');
    expect(page).toContain('catch');
    expect(page).toContain("'오류: '");
  });

  it('floating page reports a theme-list load failure', () => {
    expect(page).toContain('테마 목록을 불러오지 못했습니다');
  });
});
