import type { MetadataRoute } from 'next';
import { SITE_THEME_COLORS } from '@/lib/i18n/appIdentity';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'AtomDesignToken',
    short_name: 'AtomDesignToken',
    description:
      '검증된 UX 패턴 선택부터 브랜드 토큰, AI 프롬프트까지. 복사 한 번으로 완성되는 완전히 달라진 디자인 작업.',
    lang: 'ko',
    start_url: '/ko',
    scope: '/',
    display: 'standalone',
    background_color: SITE_THEME_COLORS.light,
    theme_color: SITE_THEME_COLORS.light,
    // Next's Manifest type takes one purpose per entry, so each size is
    // listed for both regular and maskable use.
    icons: ([192, 512] as const).flatMap((size) =>
      (['any', 'maskable'] as const).map((purpose) => ({
        src: `/icons/${size}`,
        sizes: `${size}x${size}`,
        type: 'image/png' as const,
        purpose,
      })),
    ),
  };
}
