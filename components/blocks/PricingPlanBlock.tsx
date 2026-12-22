'use client';

import React, { useMemo, useState, useEffect } from 'react';
import { Card, Button, Badge, Section } from '../ui';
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

export function PricingPlanBlock({ locale: localeProp }: { locale?: BlockLocale } = {}) {
  const locale = useBlockLocale(localeProp);
  const t = PRICING_COPY[locale];
  const tiers = useMemo(() => getTiers(locale), [locale]);
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('annual');

  return (
    <Section spacing="none" className="atom-u-p-5 atom-u-sm-p-6 atom-u-transition-colors">
      {/* 1. Header & Billing Toggle (Using Button & Badge Component) */}
      <div className="atom-u-flex atom-u-flex-col atom-u-sm-flex-row atom-u-sm-items-center atom-u-justify-between atom-u-gap-4 atom-u-mb-6">
        <div>
          <h3 className="atom-u-text-base atom-u-font-semibold atom-u-text-text-primary">
            {t.title}
          </h3>
          <p className="atom-u-text-xs atom-u-text-text-secondary atom-u-mt-0-5">
            {t.subtitle}
          </p>
        </div>

        {/* Billing Switch composed with Button components */}
        <div className="atom-u-flex atom-u-items-center atom-u-gap-1 atom-u-p-0-5 atom-u-rounded-radius-sm atom-u-bg-bg-secondary atom-u-border atom-u-border-border-subtle atom-u-text-xs atom-u-self-start atom-u-sm-self-auto">
          <Button
            size="sm"
            variant={billingCycle === 'monthly' ? 'primary' : 'ghost'}
            onClick={() => setBillingCycle('monthly')}
            className="atom-u-text-xs atom-u-py-1 atom-u-px-3 atom-u-h-auto"
          >
            {t.monthly}
          </Button>
          <Button
            size="sm"
            variant={billingCycle === 'annual' ? 'primary' : 'ghost'}
            onClick={() => setBillingCycle('annual')}
            className="atom-u-text-xs atom-u-py-1 atom-u-px-3 atom-u-h-auto atom-u-flex atom-u-items-center atom-u-gap-1"
          >
            <span>{t.annual}</span>
            <Badge variant="success" className="atom-u-text-xs atom-u-px-1-5 atom-u-py-0 atom-u-font-bold">
              -20%
            </Badge>
          </Button>
        </div>
      </div>

      {/* 2. Three Column Pricing Cards composed with Card & Button */}
      <div className="atom-u-grid atom-u-grid-cols-1 atom-u-md-grid-cols-3 atom-u-gap-4">
        {tiers.map((tier) => {
          const price = billingCycle === 'annual' ? tier.annualPrice : tier.monthlyPrice;
          return (
            <Card
              key={tier.id}
              className={`atom-u-p-5 atom-u-flex atom-u-flex-col atom-u-justify-between atom-u-transition-colors atom-u-bg-bg-primary ${
                tier.isPopular
                  ? 'atom-u-border-text-primary'
                  : 'atom-u-border-border-subtle'
              }`}
            >
              <div>
                <div className="atom-u-flex atom-u-items-center atom-u-justify-between atom-u-mb-2">
                  <h4 className="atom-u-font-semibold atom-u-text-sm atom-u-text-text-primary">{tier.name}</h4>
                  {tier.badge && (
                    <Badge variant="primary" className="atom-u-text-xs">
                      {tier.badge}
                    </Badge>
                  )}
                </div>
                <p className="atom-u-text-xs atom-u-text-text-secondary atom-u-mb-4 atom-u-leading-relaxed">
                  {tier.description}
                </p>

                <div className="atom-u-flex atom-u-items-baseline atom-u-gap-1 atom-u-mb-5">
                  <span className="atom-u-text-2xl atom-u-font-bold atom-u-tracking-tight atom-u-text-text-primary">
                    ₩{price.toLocaleString()}
                  </span>
                  <span className="atom-u-text-xs atom-u-text-text-secondary">{t.perMonth}</span>
                </div>

                <div className="atom-u-space-y-2-5 atom-u-pt-4 atom-u-border-t atom-u-border-border-subtle atom-u-text-xs">
                  {tier.features.map((feat, idx) => (
                    <div key={idx} className="atom-u-flex atom-u-items-center atom-u-gap-2">
                      {feat.included ? (
                        <Check className="atom-u-w-3-5 atom-u-h-3-5 atom-u-text-color-success atom-u-shrink-0" />
                      ) : (
                        <X className="atom-u-w-3-5 atom-u-h-3-5 atom-u-text-text-muted atom-u-shrink-0 atom-u-opacity-40" />
                      )}
                      <span className={feat.included ? 'atom-u-text-text-primary' : 'atom-u-text-text-muted atom-u-line-through atom-u-opacity-60'}>
                        {feat.text}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <Button
                variant={tier.isPopular ? 'primary' : 'secondary'}
                size="md"
                className="atom-u-w-full atom-u-mt-6 atom-u-text-xs"
              >
                {tier.ctaText}
              </Button>
            </Card>
          );
        })}
      </div>
    </Section>
  );
}
