import { ImageResponse } from 'next/og';
import ko from '../../messages/ko.json';
import en from '../../messages/en.json';
import ja from '../../messages/ja.json';

/**
 * Locale social preview image (OpenGraph/Twitter, 1200x630).
 *
 * Metadata carried og/twitter title+description but no image, so shared
 * links previewed as bare text. Copy comes from the same messages/*.json
 * hero the homepage renders. ImageResponse (satori) cannot read CSS
 * variables, so colors mirror the palette tokens by value; a guard test
 * pins them to css/atom-ui.css so they cannot drift silently. Flat solid
 * color, border, typography only — no gradient/glow/shadow.
 */
export const SOCIAL_IMAGE_SIZE = { width: 1200, height: 630 };

// atom-ignore-start: satori cannot resolve var(--atom-*); values mirror
// the palette tokens and tests/socialImage.test.ts pins them to the CSS.
export const SOCIAL_IMAGE_COLORS = {
  background: '#ffffff', // --atom-palette-white
  text: '#0f172a', // --atom-palette-gray-900
  muted: '#475569', // --atom-palette-gray-600
  accent: '#1b64da', // --atom-palette-blue-600
  border: '#e2e8f0', // --atom-palette-gray-200
} as const;
// atom-ignore-end

const MESSAGES: Record<string, typeof ko> = { ko, en, ja };

export function socialImageCopy(locale: string): {
  titleLines: string[];
  subtitle: string;
} {
  // Unknown locales fall back to Korean, matching i18n/request.ts.
  const messages = MESSAGES[locale] ?? ko;
  return {
    titleLines: messages.home.heroTitle.split(/\r?\n|\\n/),
    subtitle: messages.home.heroSubtitle,
  };
}

export function renderSocialImage(locale: string): ImageResponse {
  const { titleLines, subtitle } = socialImageCopy(locale);
  const colors = SOCIAL_IMAGE_COLORS;
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: colors.background,
          borderTop: `12px solid ${colors.accent}`,
          padding: '72px 80px',
          fontFamily: 'sans-serif',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '16px',
            fontSize: 32,
            fontWeight: 700,
            color: colors.text,
          }}
        >
          <div
            style={{
              width: 28,
              height: 28,
              backgroundColor: colors.accent,
            }}
          />
          AtomDesignToken
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              fontSize: 64,
              fontWeight: 700,
              lineHeight: 1.2,
              color: colors.text,
            }}
          >
            {titleLines.map((line) => (
              <div key={line}>{line}</div>
            ))}
          </div>
          <div style={{ fontSize: 30, lineHeight: 1.45, color: colors.muted }}>
            {subtitle}
          </div>
        </div>
        <div
          style={{
            display: 'flex',
            borderTop: `2px solid ${colors.border}`,
            paddingTop: '24px',
            fontSize: 26,
            color: colors.accent,
            fontWeight: 600,
          }}
        >
          npx atomsystem init
        </div>
      </div>
    ),
    { ...SOCIAL_IMAGE_SIZE },
  );
}
