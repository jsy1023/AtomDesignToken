import { renderAppIcon } from '@/lib/i18n/appIdentity';

// Manifest icon sizes only; anything else is not a published icon.
const ICON_SIZES = [192, 512] as const;

export function generateStaticParams() {
  return ICON_SIZES.map((size) => ({ size: String(size) }));
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ size: string }> },
) {
  const { size } = await params;
  const parsed = Number(size);
  if (!(ICON_SIZES as readonly number[]).includes(parsed)) {
    return new Response('Not found', { status: 404 });
  }
  return renderAppIcon(parsed);
}
