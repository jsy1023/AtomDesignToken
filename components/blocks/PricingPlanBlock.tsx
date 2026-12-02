'use client';

import React, { useMemo, useState } from 'react';
import { useLocale } from 'next-intl';
import { Card, Button, Badge } from '../ui';
import {
  Check,
  X,
} from 'lucide-react';

type Locale = 'ko' | 'en' | 'ja';

interface PricingTier {
  id: string;
  name: string;
  badge?: string;
  isPopular?: boolean;
  description: string;
  monthlyPrice: number;
  annualPrice: number;
  features: { text: string; included: boolean }[];
  ctaText: string;
}

const getTiers = (locale: Locale): PricingTier[] => {
  const getLocalized = (ko: string, en: string, ja: string) => ({ ko, en, ja }[locale]);

  const sharedSpec = getLocalized('W3C DTCG 표준 토큰 규격', 'W3C DTCG standard token spec', 'W3C DTCG標準トークン規格');
  const sharedCompile = getLocalized('Tailwind v4 CSS 즉시 컴파일', 'Instant Tailwind v4 CSS compile', 'Tailwind v4 CSS即時コンパイル');
  const sharedEditor = getLocalized('실시간 커스텀 테마 에디터', 'Real-time custom theme editor', 'リアルタイムカスタムテーマエディター');

  return [
    {
      id: 'starter',
      name: 'Starter',
      description: getLocalized('개인 개발자 및 오픈소스 프로젝트를 위한 플랜.', 'For individual developers and open-source projects.', '個人開発者およびオープンソースプロジェクト向けプラン。'),
      monthlyPrice: 0,
      annualPrice: 0,
      ctaText: getLocalized('무료로 시작하기', 'Start for Free', '無料で始める'),
      features: [
        { text: getLocalized('최대 3개 프로젝트 연동', 'Up to 3 connected projects', '最大3プロジェクト連携'), included: true },
        { text: sharedSpec, included: true },
        { text: sharedCompile, included: true },
        { text: sharedEditor, included: false },
        { text: getLocalized('우선 기술 지원 SLA', 'Priority technical support SLA', '優先技術サポートSLA'), included: false },
      ],
    },
    {
      id: 'pro',
      name: 'Pro',
      isPopular: true,
      badge: getLocalized('추천 플랜', 'Recommended', 'おすすめ'),
      description: getLocalized('디자인 시스템 확장을 준비하는 프로덕트 팀.', 'For product teams scaling their design system.', 'デザインシステムの拡張を進めるプロダクトチーム向け。'),
      monthlyPrice: 29000,
      annualPrice: 22000,
      ctaText: getLocalized('14일 무료 체험 시작', 'Start 14-Day Free Trial', '14日間無料トライアル'),
      features: [
        { text: getLocalized('무제한 프로젝트 & 토큰 세트', 'Unlimited projects & token sets', '無制限のプロジェクト＆トークンセット'), included: true },
        { text: sharedSpec, included: true },
        { text: sharedCompile, included: true },
        { text: sharedEditor, included: true },
        { text: getLocalized('Git 저장소 실시간 동기화', 'Real-time Git repository sync', 'Gitリポジトリリアルタイム同期'), included: true },
      ],
    },
    {
      id: 'enterprise',
      name: 'Enterprise',
      description: getLocalized('엄격한 보안과 거버넌스가 필요한 엔터프라이즈.', 'For enterprises requiring strict security and governance.', '厳格なセキュリティとガバナンスが求められるエンタープライズ向け。'),
      monthlyPrice: 99000,
      annualPrice: 79000,
      ctaText: getLocalized('영업팀 문의', 'Contact Sales', '営業チームに問い合わせ'),
      features: [
        { text: getLocalized('무제한 프로젝트 & 전용 빌드 코어', 'Unlimited projects & dedicated build core', '無制限プロジェクト＆専用ビルドコア'), included: true },
        { text: sharedSpec, included: true },
        { text: sharedCompile, included: true },
        { text: sharedEditor, included: true },
        { text: getLocalized('SSO, 감사 로그 & 99.99% SLA', 'SSO, audit logs & 99.99% SLA', 'SSO・監査ログ・99.99% SLA'), included: true },
      ],
    },
  ];
};

const PRICING_COPY: Record<Locale, { title: string; subtitle: string; monthly: string; annual: string; perMonth: string }> = {
  ko: {
    title: '요금제 플랜 선택',
    subtitle: '팀의 규모와 워크플로우에 맞는 플랜을 선택하세요.',
    monthly: '월간 결제',
    annual: '연간 결제',
    perMonth: '/월',
  },
  en: {
    title: 'Choose a Pricing Plan',
    subtitle: 'Select the plan that fits your team size and workflow.',
    monthly: 'Monthly',
    annual: 'Annual',
    perMonth: '/mo',
  },
  ja: {
    title: '料金プランを選択',
    subtitle: 'チーム規模とワークフローに合うプランをお選びください。',
    monthly: '月払い',
    annual: '年払い',
    perMonth: '/月',
  },
};

export function PricingPlanBlock() {
  const rawLocale = useLocale();
  const locale: Locale = rawLocale === 'ko' || rawLocale === 'ja' || rawLocale === 'en' ? rawLocale : 'en';
  const t = PRICING_COPY[locale];
  const tiers = useMemo(() => getTiers(locale), [locale]);
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('annual');

  return (
    <Card className="p-5 sm:p-6 transition-colors">
      {/* 1. Header & Billing Toggle (Using Button & Badge Component) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h3 className="text-base font-semibold text-(--text-primary)">
            {t.title}
          </h3>
          <p className="text-xs text-(--text-secondary) mt-0.5">
            {t.subtitle}
          </p>
        </div>

        {/* Billing Switch composed with Button components */}
        <div className="flex items-center gap-1 p-0.5 rounded-(--radius-sm) bg-(--bg-secondary) border border-(--border-subtle) text-xs self-start sm:self-auto">
          <Button
            size="sm"
            variant={billingCycle === 'monthly' ? 'primary' : 'ghost'}
            onClick={() => setBillingCycle('monthly')}
            className="text-xs py-1 px-3 h-auto"
          >
            {t.monthly}
          </Button>
          <Button
            size="sm"
            variant={billingCycle === 'annual' ? 'primary' : 'ghost'}
            onClick={() => setBillingCycle('annual')}
            className="text-xs py-1 px-3 h-auto flex items-center gap-1"
          >
            <span>{t.annual}</span>
            <Badge variant="success" className="text-xs px-1.5 py-0 font-bold">
              -20%
            </Badge>
          </Button>
        </div>
      </div>

      {/* 2. Three Column Pricing Cards composed with Card & Button */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {tiers.map((tier) => {
          const price = billingCycle === 'annual' ? tier.annualPrice : tier.monthlyPrice;
          return (
            <Card
              key={tier.id}
              className={`p-5 flex flex-col justify-between transition-colors bg-(--bg-primary) ${
                tier.isPopular
                  ? 'border-(--text-primary)'
                  : 'border-(--border-subtle)'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-semibold text-sm text-(--text-primary)">{tier.name}</h4>
                  {tier.badge && (
                    <Badge variant="primary" className="text-xs">
                      {tier.badge}
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-(--text-secondary) mb-4 leading-relaxed">
                  {tier.description}
                </p>

                <div className="flex items-baseline gap-1 mb-5">
                  <span className="text-2xl font-bold tracking-tight text-(--text-primary)">
                    ₩{price.toLocaleString()}
                  </span>
                  <span className="text-xs text-(--text-secondary)">{t.perMonth}</span>
                </div>

                <div className="space-y-2.5 pt-4 border-t border-(--border-subtle) text-xs">
                  {tier.features.map((feat, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      {feat.included ? (
                        <Check className="w-3.5 h-3.5 text-(--atom-color-success) dark:text-(--atom-color-success) shrink-0" />
                      ) : (
                        <X className="w-3.5 h-3.5 text-(--text-muted) shrink-0 opacity-40" />
                      )}
                      <span className={feat.included ? 'text-(--text-primary)' : 'text-(--text-muted) line-through opacity-60'}>
                        {feat.text}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <Button
                variant={tier.isPopular ? 'primary' : 'secondary'}
                size="md"
                className="w-full mt-6 text-xs"
              >
                {tier.ctaText}
              </Button>
            </Card>
          );
        })}
      </div>
    </Card>
  );
}
