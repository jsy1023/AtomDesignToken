import { notFound } from 'next/navigation';
import { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { BLOCKS_COLLECTION } from '@/lib/data/blocks';
import { BlockDetailPageContent } from '@/components/blocks/BlockDetailPageContent';
import { withLocalizedAlternates } from '@/lib/i18n/socialMetadata';

interface Props {
  params: Promise<{ id: string; locale: string }>;
}

export async function generateStaticParams() {
  return BLOCKS_COLLECTION.map((block) => ({
    id: block.id,
  }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id, locale } = await params;
  const block = BLOCKS_COLLECTION.find((b) => b.id === id);

  if (!block) {
    return {
      title:
        locale === 'en'
          ? 'Design Block Not Found | AtomDesignToken'
          : locale === 'ja'
          ? 'デザインブロックが見つかりません | AtomDesignToken'
          : '디자인 블록을 찾을 수 없습니다 | AtomDesignToken',
    };
  }

  return withLocalizedAlternates({
    title:
      locale === 'en'
        ? `${block.englishTitle} (${block.title}) Design Block Docs | AtomDesignToken`
        : locale === 'ja'
        ? `${block.englishTitle} (${block.title}) デザインブロックドキュメント | AtomDesignToken`
        : `${block.title} (${block.englishTitle}) 디자인 블록 문서 | AtomDesignToken`,
    description: block.summary,
  }, locale, `blocks/${id}`);
}

export default async function BlockDetailPage({ params }: Props) {
  const { id, locale } = await params;
  if (locale) {
    setRequestLocale(locale);
  }
  const block = BLOCKS_COLLECTION.find((b) => b.id === id);

  if (!block) {
    notFound();
  }

  return <BlockDetailPageContent block={block} />;
}
