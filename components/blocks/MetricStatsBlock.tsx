'use client';

import React, { useMemo, useState, useEffect } from 'react';
import { Card } from '../ui';
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  Users,
  Target,
  Server,
} from 'lucide-react';

type Locale = 'ko' | 'en' | 'ja';

interface MetricItem {
  id: string;
  label: string;
  subLabel: string;
  value: string;
  change: string;
  isPositive: boolean;
  icon: 'dollar' | 'users' | 'target' | 'server';
  sparkline: number[];
}

const getMetrics = (locale: Locale): MetricItem[] => {
  const getLocalized = (ko: string, en: string, ja: string) => ({ ko, en, ja }[locale]);

  return [
    {
      id: 'm-arr',
      label: getLocalized('월간 반복 매출 (MRR)', 'Monthly Recurring Revenue (MRR)', '月次経常収益 (MRR)'),
      subLabel: getLocalized('구독 플랜 총액', 'Total subscription plans', 'サブスクリプション合計'),
      value: '₩48,250,000',
      change: '+18.4%',
      isPositive: true,
      icon: 'dollar',
      sparkline: [35, 42, 40, 55, 60, 58, 72, 85],
    },
    {
      id: 'm-mau',
      label: getLocalized('활성 개발자 (MAU)', 'Active Developers (MAU)', 'アクティブ開発者 (MAU)'),
      subLabel: getLocalized('토큰 CLI 활성 호출자', 'Active Token CLI callers', 'トークンCLIアクティブ利用者'),
      value: getLocalized('49,210명', '49,210', '49,210人'),
      change: '+12.6%',
      isPositive: true,
      icon: 'users',
      sparkline: [20, 25, 22, 38, 45, 48, 55, 64],
    },
    {
      id: 'm-cvr',
      label: getLocalized('유료 플랜 전환율', 'Paid Plan Conversion', '有料プラン転換率'),
      subLabel: getLocalized('무료에서 Pro 업그레이드', 'Free to Pro upgrades', '無料からProへのアップグレード'),
      value: '4.92%',
      change: '-0.3%',
      isPositive: false,
      icon: 'target',
      sparkline: [60, 58, 62, 55, 50, 52, 48, 45],
    },
    {
      id: 'm-uptime',
      label: getLocalized('API 가동률 & SLA', 'API Uptime & SLA', 'API稼働率 & SLA'),
      subLabel: getLocalized('엣지 컴파일 노드 헬스', 'Edge compile node health', 'エッジコンパイルノード状態'),
      value: '99.98%',
      change: '+0.02%',
      isPositive: true,
      icon: 'server',
      sparkline: [95, 96, 98, 97, 99, 99, 100, 100],
    },
  ];
};

const VS_LAST_MONTH: Record<Locale, string> = {
  ko: '전월 동기 대비',
  en: 'vs. last month',
  ja: '前月比',
};


type BlockLocale = 'ko' | 'en' | 'ja';

/**
 * Locale for block copy without a framework i18n dependency: pass
 * `locale` explicitly, or it follows <html lang> / the browser language
 * after mount (initial render uses 'ko', the system default).
 */
function useBlockLocale(localeProp?: BlockLocale): BlockLocale {
  const [detected, setDetected] = useState<BlockLocale>('ko');
  useEffect(() => {
    if (localeProp) return;
    const lang = (document.documentElement.lang || navigator.language || '').toLowerCase();
    if (lang.startsWith('ja')) setDetected('ja');
    else if (lang.startsWith('en')) setDetected('en');
    else if (lang.startsWith('ko')) setDetected('ko');
  }, [localeProp]);
  return localeProp ?? detected;
}

export function MetricStatsBlock({ locale: localeProp }: { locale?: BlockLocale } = {}) {
  const locale = useBlockLocale(localeProp);
  const metrics = useMemo(() => getMetrics(locale), [locale]);
  const vsLastMonth = VS_LAST_MONTH[locale];
  const getIcon = (type: MetricItem['icon']) => {
    switch (type) {
      case 'dollar':
        return <DollarSign className="atom-u-w-3-5 atom-u-h-3-5 atom-u-text-accent-primary" />;
      case 'users':
        return <Users className="atom-u-w-3-5 atom-u-h-3-5 atom-u-text-accent-primary" />;
      case 'target':
        return <Target className="atom-u-w-3-5 atom-u-h-3-5 atom-u-text-atom-color-warning-b45309" />;
      case 'server':
        return <Server className="atom-u-w-3-5 atom-u-h-3-5 atom-u-text-atom-color-success-var-accent-primary" />;
    }
  };

  return (
    <Card className="atom-u-overflow-hidden atom-u-transition-colors">
      <div className="atom-u-grid atom-u-grid-cols-1 atom-u-sm-grid-cols-2 atom-u-lg-grid-cols-4 atom-u-divide-y-subtle atom-u-sm-divide-y-0 atom-u-sm-divide-x-subtle">
        {metrics.map((m) => {
          const maxVal = Math.max(...m.sparkline);
          const minVal = Math.min(...m.sparkline);
          const range = maxVal - minVal || 1;

          const points = m.sparkline
            .map((val, idx) => {
              const x = (idx / (m.sparkline.length - 1)) * 70;
              const y = 24 - ((val - minVal) / range) * 20;
              return `${x},${y}`;
            })
            .join(' ');

          return (
            <div key={m.id} className="atom-u-p-4 atom-u-sm-p-5 atom-u-flex atom-u-flex-col atom-u-justify-between atom-u-space-y-3">
              <div className="atom-u-flex atom-u-items-center atom-u-justify-between">
                <div className="atom-u-flex atom-u-items-center atom-u-gap-2">
                  <div className="atom-u-p-1-5 atom-u-rounded-radius-sm atom-u-bg-bg-secondary atom-u-border atom-u-border-border-subtle">
                    {getIcon(m.icon)}
                  </div>
                  <span className="atom-u-text-xs atom-u-text-text-secondary atom-u-font-medium">{m.label}</span>
                </div>
              </div>

              <div className="atom-u-flex atom-u-items-baseline atom-u-justify-between">
                <div>
                  <div className="atom-u-text-xl atom-u-font-bold atom-u-tracking-tight atom-u-text-text-primary">
                    {m.value}
                  </div>
                  <div className="atom-u-text-11px atom-u-text-text-secondary atom-u-mt-0-5">{m.subLabel}</div>
                </div>

                {/* Mini SVG Sparkline */}
                <div className="atom-u-w-18 atom-u-h-7">
                  <svg className="atom-u-w-full atom-u-h-full atom-u-overflow-visible" viewBox="0 0 70 24">
                    <polyline
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={points}
                      className={m.isPositive ? 'atom-u-text-atom-color-success-var-accent-primary' : 'atom-u-text-atom-color-destructive-e11d48'}
                    />
                  </svg>
                </div>
              </div>

              <div className="atom-u-pt-2 atom-u-border-t atom-u-border-border-subtle atom-u-flex atom-u-items-center atom-u-justify-between atom-u-text-11px">
                <span className="atom-u-text-text-secondary">{vsLastMonth}</span>
                <span
                  className={`atom-u-font-semibold atom-u-flex atom-u-items-center atom-u-gap-0-5 ${
                    m.isPositive ? 'atom-u-text-atom-color-success-var-accent-primary' : 'atom-u-text-atom-color-destructive-e11d48'
                  }`}
                >
                  {m.isPositive ? <TrendingUp className="atom-u-w-3 atom-u-h-3" /> : <TrendingDown className="atom-u-w-3 atom-u-h-3" />}
                  <span>{m.change}</span>
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
