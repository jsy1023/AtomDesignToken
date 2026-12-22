import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { Header } from '@/components/Header';
import { Button, Eyebrow, Heading, Text } from '@/components/ui';

/**
 * Localized 404 inside the locale layout: unknown routes and unknown
 * component/block ids land here instead of the default Next.js page
 * (English-only, unstyled, no way back into the site).
 */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('notFound');
  return {
    title: `${t('title')} | AtomSystem`,
    description: t('description'),
    robots: { index: false, follow: false },
  };
}

export default async function NotFound() {
  const locale = await getLocale();
  const t = await getTranslations('notFound');
  return (
    <div className="min-h-screen bg-(--bg-primary) text-(--text-primary) flex flex-col">
      <Header />
      <main id="main-content" tabIndex={-1} className="flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 py-16 flex flex-col items-start gap-4">
        <Eyebrow>404</Eyebrow>
        <Heading as="h1" size="display-sm" measure="base">
          {t('title')}
        </Heading>
        <Text size="lead" tone="secondary" measure="base">
          {t('description')}
        </Text>
        <div className="flex flex-wrap gap-3 pt-2">
          <Button href={`/${locale}`} variant="primary">
            {t('home')}
          </Button>
          <Button href={`/${locale}/components`} variant="secondary">
            {t('components')}
          </Button>
          <Button href={`/${locale}/guide`} variant="secondary">
            {t('guide')}
          </Button>
        </div>
      </main>
    </div>
  );
}
