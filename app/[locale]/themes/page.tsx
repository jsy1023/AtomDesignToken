import React from 'react';
import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { Header } from '@/components/Header';
import { ThemeGallery } from '@/components/themes/ThemeGallery';
import { withLocalizedAlternates } from '@/lib/i18n/socialMetadata';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return withLocalizedAlternates({
    title:
      locale === 'en'
        ? 'Themes — Live Gallery | AtomSystem'
        : locale === 'ja'
          ? 'テーマ — ライブギャラリー | AtomSystem'
          : '테마 — 라이브 갤러리 | AtomSystem',
    description:
      locale === 'en'
        ? 'Apply any registered theme live and adopt it in your project with theme --set.'
        : locale === 'ja'
          ? '登録テーマをリアルタイム適用し、theme --set でプロジェクトに導入できます。'
          : '등록 테마 전체를 실시간 적용하고 theme --set으로 프로젝트에 도입하세요.',
  }, locale, 'themes');
}

export default async function ThemesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (locale) setRequestLocale(locale);
  return (
    <div className="min-h-screen bg-(--bg-primary) text-(--text-primary) flex flex-col">
      <Header />
      <main id="main-content" tabIndex={-1} className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 flex-1">
        <ThemeGallery />
      </main>
    </div>
  );
}
