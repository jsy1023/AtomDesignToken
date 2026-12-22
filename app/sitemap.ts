import type { MetadataRoute } from 'next';
import { GALLERY_COMPONENTS } from '@/lib/data/components';
import { BLOCKS_COLLECTION } from '@/lib/data/blocks';
import { SITE_URL } from '@/lib/i18n/socialMetadata';

export { SITE_URL };

/**
 * Every public page in every locale, with hreflang alternates so search
 * engines treat ko/en/ja as translations of one page instead of
 * duplicates. Top-level routes are listed explicitly (tests/
 * sitemapRobots.test.ts fails when a new route is not added here);
 * component/block detail ids come from the same registry data the
 * detail pages render from, so they cannot drift.
 */

// Mirrors i18n/routing.ts locales; importing routing here would pull
// next-intl navigation into the sitemap route. Guarded by
// tests/sitemapRobots.test.ts.
const LOCALES = ['ko', 'en', 'ja'];

const TOP_LEVEL_ROUTES = [
  '',
  'components',
  'blocks',
  'tokens',
  'themes',
  'recipes',
  'patterns',
  'principles',
  'motion',
  'layout',
  'icons',
  'dependencies',
  'guide',
  'studio',
];

function localizedEntries(route: string): MetadataRoute.Sitemap {
  const suffix = route ? `/${route}` : '';
  const languages = Object.fromEntries(
    LOCALES.map((locale) => [locale, `${SITE_URL}/${locale}${suffix}`]),
  );
  return LOCALES.map((locale) => ({
    url: `${SITE_URL}/${locale}${suffix}`,
    alternates: { languages },
  }));
}

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...TOP_LEVEL_ROUTES.flatMap(localizedEntries),
    ...GALLERY_COMPONENTS.flatMap((comp) =>
      localizedEntries(`components/${comp.id}`),
    ),
    ...BLOCKS_COLLECTION.flatMap((block) =>
      localizedEntries(`blocks/${block.id}`),
    ),
  ];
}
