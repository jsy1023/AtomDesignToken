import type { Metadata, Viewport } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { routing } from '@/i18n/routing';
import { SITE_URL, withLocalizedAlternates } from '@/lib/i18n/socialMetadata';
import { SITE_THEME_COLORS } from '@/lib/i18n/appIdentity';
import { ThemeEditorRoot } from '@/components/editor/ThemeEditorRoot';
import '../globals.css';
import '../../css/atom-ui.css';

// Browser chrome follows the same light/dark surfaces the page paints.
export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: SITE_THEME_COLORS.light },
    { media: '(prefers-color-scheme: dark)', color: SITE_THEME_COLORS.dark },
  ],
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

interface LocaleLayoutProps {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({
  params
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const isEn = locale === 'en';
  const isJa = locale === 'ja';

  return withLocalizedAlternates({
    metadataBase: new URL(SITE_URL),
    title: isJa
      ? 'AtomDesignToken - UI/UXデザイナーのFigma解放 | 言葉でデザインする時代'
      : isEn
      ? 'AtomDesignToken - Universal Design Token & Real-world UX Pattern System'
      : 'AtomDesignToken - UI/UX 디자이너의 피그마 해방 | 말로 디자인하는 시대',
    description: isJa
      ? '検証済みのUXパターンの選択からブランドトークン、AIプロンプトまで。一度のコピーで完了する全く新しいデザイン作業。'
      : isEn
      ? 'Universal W3C DTCG design tokens, accessible production UI components, and vetted UX patterns for enterprise applications.'
      : '검증된 UX 패턴 선택부터 브랜드 토큰, AI 프롬프트까지. 복사 한 번으로 완성되는 완전히 달라진 디자인 작업.',
  }, locale, '');
}

export default async function LocaleLayout({
  children,
  params
}: LocaleLayoutProps) {
  const { locale } = await params;

  if (!routing.locales.includes(locale as any)) {
    notFound();
  }

  setRequestLocale(locale);
  const messages = await getMessages();
  const t = await getTranslations('accessibility');

  return (
    <html lang={locale} suppressHydrationWarning>
      <body
        className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] antialiased"
        suppressHydrationWarning
      >
        <NextIntlClientProvider messages={messages} locale={locale}>
          {/* First focusable element on every page: lets keyboard users
              jump past the header navigation straight to <main>. */}
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-(--radius) focus:border focus:border-(--border-strong) focus:bg-(--bg-primary) focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-(--text-primary)"
          >
            {t('skipToContent')}
          </a>
          <ThemeEditorRoot>
            {children}
          </ThemeEditorRoot>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
