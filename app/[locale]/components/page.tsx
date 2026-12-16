import React from 'react';
import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { Header } from '@/components/Header';
import { ComponentLiveGallery } from '@/components/docs/ComponentLiveGallery';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return {
    title:
      locale === 'en'
        ? 'Components — Live Previews | AtomSystem'
        : locale === 'ja'
          ? 'コンポーネント — ライブプレビュー | AtomSystem'
          : '컴포넌트 — 라이브 프리뷰 | AtomSystem',
  };
}

export default async function ComponentsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (locale) setRequestLocale(locale);
  return (
    <div>
      <Header />
      <main>
        <ComponentLiveGallery />
      </main>
    </div>
  );
}
