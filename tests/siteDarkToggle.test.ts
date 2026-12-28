import { describe, it, expect, vi, afterEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { applyThemeToDOM, canApplyInitialStudioTheme } from '../lib/services/themeEngine';
import { DEFAULT_THEME_CONFIG } from '../lib/data/themeEditorDefaults';
import { applyStudioThemeToRoot, canApplyStudioThemeOnMount } from '../components/ui/ThemeSwitcher';

function fakeRoot() {
  const inline = new Map<string, string>();
  const classes = new Set<string>();
  const attrs = new Map<string, string>();
  const root = {
    classList: {
      add: (c: string) => classes.add(c),
      remove: (c: string) => classes.delete(c),
      contains: (c: string) => classes.has(c),
    },
    setAttribute: (k: string, v: string) => attrs.set(k, v),
    getAttribute: (k: string) => attrs.get(k) ?? null,
    style: {
      setProperty: (k: string, v: string) => inline.set(k, v),
      removeProperty: (k: string) => inline.delete(k),
      colorScheme: '',
    },
  };
  vi.stubGlobal('document', {
    documentElement: root,
    head: { appendChild: vi.fn() },
    getElementById: () => null,
    createElement: () => ({ id: '', textContent: '' }),
  });
  return { root, inline, classes, attrs };
}

const studioTheme = (mode: 'light' | 'dark') =>
  ({
    id: mode === 'dark' ? 'dark-cyber' : 'ocean-blue',
    name: mode,
    mode,
    borderRadius: '8px',
    colors: {
      primary: '#2563eb',
      primaryHover: '#1d4ed8',
      primaryLight: '#e8f3ff',
      bgPrimary: mode === 'dark' ? '#0a0a0a' : '#ffffff',
      bgSecondary: mode === 'dark' ? '#141414' : '#f8f9fa',
      textPrimary: mode === 'dark' ? '#ededed' : '#191f28',
      textSecondary: '#8b95a1',
      textMuted: '#b0b8c1',
      borderSubtle: mode === 'dark' ? '#222222' : '#f2f4f6',
      borderStrong: mode === 'dark' ? '#333333' : '#e5e8eb',
      statusSuccess: '#10b981',
      statusDanger: '#f43f5e',
      statusWarning: '#f59e0b',
    },
  }) as never;

describe('site dark toggle', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('applyThemeToDOM overrides inline vars left by ThemeSwitcher', () => {
    const inline = new Map<string, string>([['--bg-primary', '#ffffff']]);
    const classes = new Set<string>();
    const root = {
      classList: { add: (c: string) => classes.add(c), remove: (c: string) => classes.delete(c) },
      setAttribute: vi.fn(),
      style: {
        setProperty: (k: string, v: string) => inline.set(k, v),
        removeProperty: (k: string) => inline.delete(k),
        colorScheme: '',
      },
    };
    vi.stubGlobal('document', {
      documentElement: root,
      head: { appendChild: vi.fn() },
      getElementById: () => null,
      createElement: () => ({ id: '', textContent: '' }),
    });
    const dark = {
      ...DEFAULT_THEME_CONFIG,
      color: { ...DEFAULT_THEME_CONFIG.color, bgPrimary: '#0a0a0a', bgSecondary: '#141414', textPrimary: '#ededed' },
    };
    applyThemeToDOM(dark as never);
    expect(inline.get('--bg-primary')).toBe('#0a0a0a');
    expect(inline.get('--text-primary')).toBe('#ededed');
    // secondary surfaces (buttons/cards) must follow the mode too
    expect(inline.get('--atom-bg-surface')).toBe('#141414');
    expect(inline.get('--atom-bg-muted')).toBe('#141414');
    expect(inline.get('--atom-color-secondary')).toBe('#334155');
    expect(classes.has('dark')).toBe(true);
    expect(root.style.colorScheme).toBe('dark');
  });

  it('applyStudioThemeToRoot syncs .dark class and data-theme with theme mode', () => {
    const { classes, attrs, inline } = fakeRoot();
    applyStudioThemeToRoot(studioTheme('dark'));
    expect(inline.get('--bg-primary')).toBe('#0a0a0a');
    expect(classes.has('dark')).toBe(true);
    expect(attrs.get('data-theme')).toBe('dark');
    applyStudioThemeToRoot(studioTheme('light'));
    expect(inline.get('--bg-primary')).toBe('#ffffff');
    expect(classes.has('dark')).toBe(false);
    expect(attrs.get('data-theme')).toBe('light');
  });

  it('mount-time studio theme does not clobber a user-toggled color mode', () => {
    // 새로고침/페이지 이동 시 ThemeSwitcher 마운트 효과가
    // 헤더 토글로 저장된 다크 모드를 라이트 스튜디오 테마로 덮으면 안 된다.
    expect(canApplyStudioThemeOnMount('dark', 'light')).toBe(false);
    expect(canApplyStudioThemeOnMount('light', 'dark')).toBe(false);
    expect(canApplyStudioThemeOnMount('dark', 'dark')).toBe(true);
    expect(canApplyStudioThemeOnMount(null, 'light')).toBe(true);

    const { root, inline, attrs } = fakeRoot();
    const dark = {
      ...DEFAULT_THEME_CONFIG,
      color: { ...DEFAULT_THEME_CONFIG.color, bgPrimary: '#0a0a0a', bgSecondary: '#141414', textPrimary: '#ededed' },
    };
    applyThemeToDOM(dark as never); // 헤더 토글 + 저장된 테마 복원
    if (canApplyStudioThemeOnMount(root.getAttribute('data-theme'), 'light')) {
      applyStudioThemeToRoot(studioTheme('light')); // ThemeSwitcher 마운트 효과
    }
    expect(inline.get('--bg-primary')).toBe('#0a0a0a');
    expect(attrs.get('data-theme')).toBe('dark');
  });

  it('local studio header toggle goes through the theme provider, not class flips', () => {
    // 로컬 스튜디오(localhost:4000) 헤더가 .dark 클래스만 뒤집으면
    // ThemeEditorProvider/ThemeSwitcher가 박은 인라인 --bg-primary가 이겨서
    // 화면 색이 안 바뀌고, 새로고침하면 선택도 사라진다.
    const src = fs.readFileSync(
      path.join(process.cwd(), 'src/studioApp/shims/StudioLocalHeader.tsx'),
      'utf8'
    );
    expect(src).toContain('useThemeEditor');
    expect(src).toContain('toggleColorMode');
    expect(src).toContain('colorMode');
    expect(src).not.toContain('classList.add');
    expect(src).not.toContain('classList.remove');
  });

  it('studio initial theme does not clobber a saved user color mode on reload', () => {
    // 스튜디오 진입 시 기본 테마(ocean-blue)를 무조건 applyFullTheme하면
    // 저장된 다크 토글이 라이트로 덮이고 그 값이 다시 저장된다.
    expect(canApplyInitialStudioTheme('#0a0a0a', 'light', false)).toBe(false);
    expect(canApplyInitialStudioTheme('#ffffff', 'dark', false)).toBe(false);
    expect(canApplyInitialStudioTheme('#0a0a0a', 'dark', false)).toBe(true);
    expect(canApplyInitialStudioTheme(null, 'light', false)).toBe(true);
    // URL로 테마를 명시한 경우는 사용자 선택이므로 적용한다.
    expect(canApplyInitialStudioTheme('#0a0a0a', 'light', true)).toBe(true);
  });

  it('floating ThemeSwitcher does not apply theme in production', () => {
    const src = fs.readFileSync(path.join(process.cwd(), 'components/ui/ThemeSwitcher.tsx'), 'utf8');
    expect(src).toContain("variant === 'floating' && !allowInProduction && !isLocalHost");
  });

  it('guide lists new CLI commands and the registered component count', () => {
    const src = fs.readFileSync(path.join(process.cwd(), 'components/guide/GuideGettingStarted.tsx'), 'utf8');
    for (const cmd of ['manifest', 'plan --check', 'tokens --audit', 'instructions', 'bundle']) {
      expect(src).toContain(cmd);
    }
    expect(src).toContain('SEARCH_COMPONENTS.length');
    expect(src).toContain('plan-figma');
  });
});
