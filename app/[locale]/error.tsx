'use client';

import { useLocale, useTranslations } from 'next-intl';
import { Header } from '@/components/Header';
import { Button, Eyebrow, Heading, Text } from '@/components/ui';

/**
 * Localized error boundary inside the locale layout: a runtime error
 * in any page lands here instead of the default Next.js error screen
 * (English-only, unstyled, manual reload as the only recovery).
 * reset() re-renders the failed segment without a full reload.
 */
export default function LocaleError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const locale = useLocale();
  const t = useTranslations('errorPage');
  return (
    <div className="min-h-screen bg-(--bg-primary) text-(--text-primary) flex flex-col">
      <Header />
      <main
        id="main-content"
        tabIndex={-1}
        className="flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 py-16 flex flex-col items-start gap-4"
      >
        <Eyebrow>{t('eyebrow')}</Eyebrow>
        <Heading as="h1" size="display-sm" measure="base">
          {t('title')}
        </Heading>
        <Text size="lead" tone="secondary" measure="base">
          {t('description')}
        </Text>
        <div className="flex flex-wrap gap-3 pt-2">
          <Button variant="primary" onClick={() => reset()}>
            {t('retry')}
          </Button>
          <Button href={`/${locale}`} variant="secondary">
            {t('home')}
          </Button>
        </div>
      </main>
    </div>
  );
}
