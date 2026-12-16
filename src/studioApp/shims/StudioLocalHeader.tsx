import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { Badge, Button } from '@/components/ui';
import { useThemeEditor } from '@/components/editor/ThemeEditorProvider';
import { useStudioLocaleControl } from './next-intl';

export function Header() {
  const { locale, setLocale } = useStudioLocaleControl();
  // .dark 클래스만 뒤집으면 프로바이더/ThemeSwitcher가 박은 인라인
  // --bg-primary 등이 이겨서 화면이 안 바뀌고 선택도 저장되지 않는다.
  // 사이트 헤더와 같은 toggleColorMode로 인라인 변수·data-theme·저장을
  // 한 번에 동기화한다.
  const { colorMode, toggleColorMode } = useThemeEditor();
  const isDark = colorMode === 'dark';

  return (
    <header className="h-12 px-4 border-b border-(--border-subtle) bg-(--bg-primary) flex items-center justify-between shrink-0">
      <div className="flex items-center gap-2.5">
        <div className="w-6 h-6 rounded-(--radius-sm) bg-(--accent-primary) text-white flex items-center justify-center font-mono text-xs font-bold">
          A
        </div>
        <span className="font-semibold text-sm tracking-tight">AtomSystem</span>
        <Badge variant="success">Local Studio</Badge>
      </div>

      <div className="flex items-center gap-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setLocale(locale === 'ko' ? 'en' : locale === 'en' ? 'ja' : 'ko')}
          className="text-xs font-mono"
        >
          {locale.toUpperCase()}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={toggleColorMode}
          aria-label="Toggle color mode"
          className="px-2"
        >
          {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </Button>
      </div>
    </header>
  );
}
