import { renderSocialImage, SOCIAL_IMAGE_SIZE } from '@/lib/i18n/socialImage';

export const alt = 'AtomDesignToken';
export const size = SOCIAL_IMAGE_SIZE;
export const contentType = 'image/png';

export function generateStaticParams() {
  return ['ko', 'en', 'ja'].map((locale) => ({ locale }));
}

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  return renderSocialImage(locale);
}
