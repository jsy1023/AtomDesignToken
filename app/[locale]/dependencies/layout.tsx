import type { Metadata } from 'next';
import { localizedPageMetadata } from '@/lib/i18n/pageMetadata';

// The dependencies page is a client component and cannot export metadata itself;
// this server layout gives the route its own localized title/description
// instead of inheriting the homepage metadata.
export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return localizedPageMetadata(locale, 'dependencies');
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
