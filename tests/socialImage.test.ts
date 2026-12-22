import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { withLocalizedAlternates } from '../lib/i18n/socialMetadata';
import { SOCIAL_IMAGE_COLORS, socialImageCopy } from '../lib/i18n/socialImage';

const root = process.cwd();

// OpenGraph/Twitter tags exist but carry no image, so shared links still
// preview as bare text. The locale image routes must exist, metadata must
// point at them, and the rendered copy/colors must come from the same
// messages dictionary and palette tokens as the site itself.
describe('localized social preview image', () => {
  it('metadata references the locale image with a large Twitter card', () => {
    const meta = withLocalizedAlternates({ title: 'T', description: 'D' }, 'ja', 'themes');
    expect(meta.openGraph).toMatchObject({
      images: [{ url: '/ja/opengraph-image', width: 1200, height: 630 }],
    });
    expect(meta.twitter).toMatchObject({
      card: 'summary_large_image',
      images: ['/ja/opengraph-image'],
    });
  });

  it('copy comes from messages home hero, split into lines, ko fallback', () => {
    for (const locale of ['ko', 'en', 'ja']) {
      const messages = JSON.parse(
        fs.readFileSync(path.join(root, `messages/${locale}.json`), 'utf8'),
      );
      const copy = socialImageCopy(locale);
      expect(copy.titleLines.join(' ')).toBe(
        messages.home.heroTitle.replace(/\r?\n|\\n/g, ' '),
      );
      expect(copy.subtitle).toBe(messages.home.heroSubtitle);
      expect(copy.titleLines.length).toBeGreaterThan(1);
    }
    expect(socialImageCopy('fr')).toEqual(socialImageCopy('ko'));
  });

  it('colors mirror the palette tokens (ImageResponse cannot read CSS vars)', () => {
    const css = fs.readFileSync(path.join(root, 'css/atom-ui.css'), 'utf8');
    const token = (name: string) =>
      css.match(new RegExp(`--atom-palette-${name}:\\s*(#[0-9a-f]+)`))?.[1];
    expect(SOCIAL_IMAGE_COLORS.background).toBe(token('white') ?? '#ffffff');
    expect(SOCIAL_IMAGE_COLORS.text).toBe(token('gray-900'));
    expect(SOCIAL_IMAGE_COLORS.muted).toBe(token('gray-600'));
    expect(SOCIAL_IMAGE_COLORS.accent).toBe(token('blue-600'));
    expect(SOCIAL_IMAGE_COLORS.border).toBe(token('gray-200'));
  });

  it('locale image routes exist for OpenGraph and Twitter', () => {
    for (const file of [
      'app/[locale]/opengraph-image.tsx',
      'app/[locale]/twitter-image.tsx',
    ]) {
      const source = fs.readFileSync(path.join(root, file), 'utf8');
      expect(source, file).toContain('renderSocialImage');
    }
    const helper = fs.readFileSync(
      path.join(root, 'lib/i18n/socialImage.tsx'),
      'utf8',
    );
    expect(helper).toContain('ImageResponse');
    expect(helper).toContain('socialImageCopy');
    expect(helper).not.toMatch(/linear-gradient|boxShadow/);
  });
});
