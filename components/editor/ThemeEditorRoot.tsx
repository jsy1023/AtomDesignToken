'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { ThemeEditorProvider } from './ThemeEditorProvider';
import { ThemeSwitcher } from '@/components/ui/ThemeSwitcher';

/**
 * 전체 애플리케이션에 테마 컨텍스트 및 W3C DTCG 토큰을 제공하는 루트 래퍼입니다.
 * 단독 블록 프리뷰(/blocks/view/[id])는 방해 요소 없는 전체화면이 목적이라
 * 플로팅 테마 스위처를 띄우지 않는다 (자체 플로팅 바가 라이트/다크를 제공).
 */
export function ThemeEditorRoot({ children }: { children?: React.ReactNode }) {
  const pathname = usePathname();
  const isStandaloneBlockPreview = /\/blocks\/view\//.test(pathname ?? '');
  return (
    <ThemeEditorProvider>
      {children}
      {!isStandaloneBlockPreview && <ThemeSwitcher variant="floating" />}
    </ThemeEditorProvider>
  );
}
