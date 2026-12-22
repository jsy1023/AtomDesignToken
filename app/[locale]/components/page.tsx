import React from 'react';
import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { ComponentLiveGallery } from '@/components/docs/ComponentLiveGallery';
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
        ? 'Components — Live Previews | AtomSystem'
        : locale === 'ja'
          ? 'コンポーネント — ライブプレビュー | AtomSystem'
          : '컴포넌트 — 라이브 프리뷰 | AtomSystem',
    description:
      locale === 'en'
        ? 'Production UI components bound to semantic design tokens, with live previews.'
        : locale === 'ja'
          ? 'セマンティックトークンと連動した本番UIコンポーネントをライブプレビューで確認できます。'
          : '시맨틱 토큰과 결합된 프로덕션 UI 컴포넌트를 라이브 프리뷰로 확인하세요.',
  }, locale, 'components');
}

export default async function ComponentsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (locale) setRequestLocale(locale);
  // The components layout already renders the global Header and docs
  // sidebar; rendering another Header here duplicated it inside the
  // content column and squeezed the gallery.
  return <ComponentLiveGallery />;
}
