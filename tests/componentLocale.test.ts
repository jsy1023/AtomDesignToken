import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Pagination } from '../components/ui/Pagination';
import { Calendar } from '../components/ui/Calendar';
import { Stepper } from '../components/ui/Stepper';
import { Rating } from '../components/ui/Rating';
import { Avatar } from '../components/ui/Avatar';
import { Select } from '../components/ui/Select';
import { TokenSelect } from '../components/ui/TokenSelect';
import { ThemeSwitcher } from '../components/ui/ThemeSwitcher';
import { COMPONENT_CONTENT_PROPS } from '../lib/services/atomManifest';
import { SUPPORT_MODULES } from '../lib/services/componentDeps';

// Pattern audit (component internal strings): the site ships KO/EN/JA,
// but installed components hardcode Korean internal text — Pagination
// renders visible "이전/다음", Calendar renders "2026년 12월" with Korean
// weekday headers, Rating/Avatar announce Korean aria labels, and the
// Select placeholder defaults to Korean. An EN/JA project using these
// components cannot change any of it. A `locale` prop (default 'ko',
// so existing screens are unchanged) must switch every internal string.
describe('component locale switches internal strings', () => {
  it('Pagination prev/next follow locale, Korean by default', () => {
    const ko = renderToStaticMarkup(React.createElement(Pagination, { totalPages: 5, currentPage: 2 } as never));
    expect(ko).toContain('이전');
    const en = renderToStaticMarkup(React.createElement(Pagination, { totalPages: 5, currentPage: 2, locale: 'en' } as never));
    expect(en).toContain('Previous');
    expect(en).toContain('Next');
    expect(en).not.toContain('이전');
    const ja = renderToStaticMarkup(React.createElement(Pagination, { totalPages: 5, currentPage: 2, locale: 'ja' } as never));
    expect(ja).toContain('前へ');
    expect(ja).toContain('次へ');
  });

  it('Calendar month title, weekdays and day labels follow locale', () => {
    const en = renderToStaticMarkup(React.createElement(Calendar, {
      selected: new Date(2026, 11, 25), locale: 'en',
    } as never));
    expect(en).toContain('December 2026');
    expect(en).toContain('Sun');
    expect(en).toContain('December 25, 2026');
    expect(en).not.toContain('년');
    const ja = renderToStaticMarkup(React.createElement(Calendar, {
      selected: new Date(2026, 11, 25), locale: 'ja',
    } as never));
    expect(ja).toContain('2026年12月');
    expect(ja).toContain('2026年12月25日');
  });

  it('Stepper and Rating announcements follow locale', () => {
    const stepper = renderToStaticMarkup(React.createElement(Stepper, {
      steps: ['Cart', 'Pay'], current: 1, locale: 'en',
    } as never));
    expect(stepper).toContain('(completed)');
    expect(stepper).toContain('(current step)');
    expect(stepper).not.toContain('완료');
    const rating = renderToStaticMarkup(React.createElement(Rating, {
      defaultValue: 3, locale: 'en',
    } as never));
    expect(rating).toContain('aria-label="Rating"');
    expect(rating).toContain('3 out of 5 stars');
  });

  it('Avatar presence and Select placeholder follow locale', () => {
    const avatar = renderToStaticMarkup(React.createElement(Avatar, {
      fallback: 'A', status: 'online', locale: 'en',
    } as never));
    expect(avatar).toContain('Online');
    const select = renderToStaticMarkup(React.createElement(Select, {
      options: [{ value: 'a', label: 'A' }], locale: 'ja',
    } as never));
    expect(select).toContain('選択してください');
  });

  it('TokenSelect placeholder and ThemeSwitcher editor label follow locale', () => {
    const ko = renderToStaticMarkup(React.createElement(TokenSelect, { options: [] } as never));
    expect(ko).toContain('토큰 검색 및 선택...');
    const en = renderToStaticMarkup(React.createElement(TokenSelect, { options: [], locale: 'en' } as never));
    expect(en).toContain('Search and select a token...');
    expect(en).not.toContain('토큰 검색');
    const ja = renderToStaticMarkup(React.createElement(TokenSelect, { options: [], locale: 'ja' } as never));
    expect(ja).toContain('トークンを検索して選択...');
    const themeEn = renderToStaticMarkup(React.createElement(ThemeSwitcher, {
      variant: 'floating', allowInProduction: true, locale: 'en',
    } as never));
    expect(themeEn).toContain('aria-label="Theme editor"');
    expect(themeEn).not.toContain('테마 에디터');
    const themeKo = renderToStaticMarkup(React.createElement(ThemeSwitcher, {
      variant: 'floating', allowInProduction: true,
    } as never));
    expect(themeKo).toContain('aria-label="테마 에디터"');
    const dropJa = renderToStaticMarkup(React.createElement(ThemeSwitcher, { locale: 'ja' } as never));
    expect(dropJa).toContain('aria-label="テーマを選択"');
  });

  it('manifest exposes locale and add copies the labels support module', () => {
    for (const id of ['pagination', 'calendar', 'stepper', 'rating', 'avatar', 'select', 'token-select', 'theme-switcher']) {
      expect(COMPONENT_CONTENT_PROPS[id], id).toContain('locale');
    }
    expect(SUPPORT_MODULES).toContain('labels.ts');
  });
});
