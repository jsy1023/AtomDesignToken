import React from 'react';
import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { Header } from '@/components/Header';
import { RecipeGallery } from '@/components/recipes/RecipeGallery';
import manifestJson from '../../../atom.manifest.json';
import type { AtomManifest } from '@/lib/services/atomManifest';
import { buildPlaygroundManifest, buildRecipeGallery } from '@/lib/services/recipeGallery';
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
        ? 'Recipes — Purpose-first starting screens | AtomSystem'
        : locale === 'ja'
          ? 'レシピ — 目的から始める画面 | AtomSystem'
          : '레시피 — 목적 기반 시작 화면 | AtomSystem',
    description:
      locale === 'en'
        ? 'Purpose-first starter recipes bound to registered template plans, with a plan playground.'
        : locale === 'ja'
          ? '登録テンプレートplanと連動した目的別スターターレシピと plan プレイグラウンド。'
          : '등록된 템플릿 plan과 연결된 목적 기반 시작 레시피와 plan 플레이그라운드.',
  }, locale, 'recipes');
}

export default async function RecipesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (locale) setRequestLocale(locale);
  const manifest = manifestJson as unknown as AtomManifest;
  const entries = buildRecipeGallery(manifest);
  // The browser only receives the lightweight playground manifest; the
  // full atom.manifest.json stays on the server.
  const playgroundManifest = buildPlaygroundManifest(manifest);
  return (
    <div className="min-h-screen bg-(--bg-primary) text-(--text-primary) flex flex-col">
      <Header />
      <main id="main-content" tabIndex={-1} className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 flex-1">
        <RecipeGallery entries={entries} playgroundManifest={playgroundManifest} />
      </main>
    </div>
  );
}
