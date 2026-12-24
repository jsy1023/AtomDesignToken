import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

// Blocks are copied into React / Next.js / Vite projects by `atomsystem
// add` (README). They must not import next-intl: a Vite or plain React
// project has no next-intl provider, so useLocale() would break the
// copied block even after installing the package. Locale comes from an
// optional `locale` prop, falling back to <html lang> / browser language.
const BLOCKS = [
  'CardListBlock',
  'FileExplorerBlock',
  'InteractiveChatBlock',
  'MetricStatsBlock',
  'PricingPlanBlock',
  'RealtimeChartBlock',
  'SliderShowcaseBlock',
  'DashboardShellBlock',
  'LoginScreenBlock',
  'SettingsPanelBlock',
];

describe('packaged blocks have no framework i18n dependency', () => {
  it.each(BLOCKS)('%s does not import next-intl and accepts a locale prop', (name) => {
    const source = fs.readFileSync(
      path.join(process.cwd(), 'components/blocks', `${name}.tsx`),
      'utf-8',
    );
    expect(source).not.toContain('next-intl');
    expect(source).not.toContain('useLocale');
    expect(source).toContain(`export function ${name}({ locale: localeProp }`);
    expect(source).toContain('document.documentElement.lang');
  });
});
