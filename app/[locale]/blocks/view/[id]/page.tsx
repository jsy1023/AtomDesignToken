import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { BLOCKS_COLLECTION } from '@/lib/data/blocks';
import { BlockStandalonePreview } from '@/components/blocks/BlockStandalonePreview';
import type { BlockLocale } from '@/components/blocks/renderBlockComponent';

interface Props {
  params: Promise<{ id: string; locale: string }>;
  searchParams: Promise<{ embed?: string }>;
}

export async function generateStaticParams() {
  return BLOCKS_COLLECTION.map((block) => ({ id: block.id }));
}

/**
 * Standalone full-screen block preview (no site header/sidebar).
 * `?embed=1` is the isolated iframe document used by the /blocks
 * showcase resizer; without it, a floating bar offers back-to-docs,
 * light/dark toggle, and CLI copy.
 */
export default async function BlockViewPage({ params, searchParams }: Props) {
  const { id, locale } = await params;
  const { embed } = await searchParams;
  if (locale) {
    setRequestLocale(locale);
  }
  const block = BLOCKS_COLLECTION.find((b) => b.id === id);
  if (!block) {
    notFound();
  }
  const blockLocale: BlockLocale = locale === 'en' || locale === 'ja' ? locale : 'ko';
  return <BlockStandalonePreview block={block} locale={blockLocale} embed={embed === '1'} />;
}
