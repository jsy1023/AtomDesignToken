import type { Metadata } from 'next';

/**
 * Canonical + hreflang + OpenGraph/Twitter for every public page.
 *
 * The sitemap already declares ko/en/ja alternates, but no page emitted
 * them in <head>, and none emitted OpenGraph/Twitter tags, so shared
 * links previewed bare. Every generateMetadata site wraps its
 * title/description with this helper so the social preview always
 * matches the page and locale actually being shared.
 */
export const SITE_URL = 'https://system.atomground.com';

const LOCALES = ['ko', 'en', 'ja'] as const;
const OG_LOCALE: Record<string, string> = {
  ko: 'ko_KR',
  en: 'en_US',
  ja: 'ja_JP',
};

export function withLocalizedAlternates(
  metadata: Metadata,
  locale: string,
  route: string,
): Metadata {
  // Unknown locales fall back to Korean, matching i18n/request.ts.
  const current = (LOCALES as readonly string[]).includes(locale)
    ? locale
    : 'ko';
  const suffix = route ? `/${route.replace(/^\/+|\/+$/g, '')}` : '';
  const urlFor = (loc: string) => `${SITE_URL}/${loc}${suffix}`;
  const title =
    typeof metadata.title === 'string' ? metadata.title : undefined;
  const description =
    typeof metadata.description === 'string'
      ? metadata.description
      : undefined;
  return {
    ...metadata,
    alternates: {
      canonical: urlFor(current),
      languages: {
        ...Object.fromEntries(LOCALES.map((loc) => [loc, urlFor(loc)])),
        'x-default': urlFor('ko'),
      },
    },
    openGraph: {
      title,
      description,
      url: urlFor(current),
      siteName: 'AtomDesignToken',
      locale: OG_LOCALE[current],
      alternateLocale: LOCALES.filter((loc) => loc !== current).map(
        (loc) => OG_LOCALE[loc],
      ),
      type: 'website',
      images: [
        {
          url: `/${current}/opengraph-image`,
          width: 1200,
          height: 630,
          alt: 'AtomDesignToken',
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [`/${current}/opengraph-image`],
    },
  };
}
