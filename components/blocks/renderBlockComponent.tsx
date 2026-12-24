import React from 'react';
import { RealtimeChartBlock } from './RealtimeChartBlock';
import { InteractiveChatBlock } from './InteractiveChatBlock';
import { CardListBlock } from './CardListBlock';
import { SliderShowcaseBlock } from './SliderShowcaseBlock';
import { PricingPlanBlock } from './PricingPlanBlock';
import { MetricStatsBlock } from './MetricStatsBlock';
import { FileExplorerBlock } from './FileExplorerBlock';
import { DashboardShellBlock } from './DashboardShellBlock';
import { LoginScreenBlock } from './LoginScreenBlock';
import { SettingsPanelBlock } from './SettingsPanelBlock';

export type BlockLocale = 'ko' | 'en' | 'ja';

type BlockComponent = React.ComponentType<{ locale?: BlockLocale }>;

/** Single registry mapping a block id to its live component. Both the
 *  /blocks showcase stack and the block detail page render through here so
 *  the id -> component mapping exists exactly once. */
export const BLOCK_COMPONENTS: Record<string, BlockComponent> = {
  'realtime-chart': RealtimeChartBlock,
  'interactive-chat': InteractiveChatBlock,
  'card-list': CardListBlock,
  'interactive-slider': SliderShowcaseBlock,
  'pricing-table': PricingPlanBlock,
  'metric-stats': MetricStatsBlock,
  'file-explorer': FileExplorerBlock,
  'dashboard-shell': DashboardShellBlock,
  'login-screen': LoginScreenBlock,
  'settings-panel': SettingsPanelBlock,
};

export function renderBlockComponent(blockId: string, locale?: BlockLocale): React.ReactNode {
  const Component = BLOCK_COMPONENTS[blockId];
  if (!Component) return null;
  return <Component locale={locale} />;
}
