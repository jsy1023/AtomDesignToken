'use client';

import React, { useState, useEffect } from 'react';
import { Card, Button, Slider, Section } from '../ui';
import {
  Users,
  HardDrive,
  Cpu,
  FileSpreadsheet,
} from 'lucide-react';

type Locale = 'ko' | 'en' | 'ja';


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

export function SliderShowcaseBlock({ locale: localeProp }: { locale?: BlockLocale } = {}) {
  const locale = useBlockLocale(localeProp);
  const [teamMembers, setTeamMembers] = useState<number>(15);
  const [storageGb, setStorageGb] = useState<number>(200);
  const [computeUnits, setComputeUnits] = useState<number>(4);

  const memberCost = teamMembers * 12000;
  const storageCost = storageGb * 150;
  const computeCost = computeUnits * 45000;
  const totalCost = memberCost + storageCost + computeCost;

  const getLocalized = (ko: string, en: string, ja: string) => ({ ko, en, ja }[locale]);

  const t = {
    teamMembers: getLocalized('팀 멤버 수', 'Team Members', 'チームメンバー数'),
    membersBadge: getLocalized(`${teamMembers} 명`, `${teamMembers} members`, `${teamMembers} 人`),
    minMembers: getLocalized('1명', '1', '1人'),
    maxMembers: getLocalized('100명', '100', '100人'),
    cloudStorage: getLocalized('클라우드 토큰 저장소', 'Cloud Token Storage', 'クラウドトークンストレージ'),
    buildCores: getLocalized('빌드 & 컴파일 엔진 코어', 'Build & Compile Engine Cores', 'ビルド＆コンパイルエンジンコア'),
    costBreakdown: getLocalized('비용 산출 내역', 'Cost Breakdown', '費用内訳'),
    teamSeats: getLocalized(`팀 좌석 (${teamMembers}명)`, `Team Seats (${teamMembers})`, `チームシート (${teamMembers}人)`),
    storageRow: getLocalized(`스토리지 (${storageGb}GB)`, `Storage (${storageGb}GB)`, `ストレージ (${storageGb}GB)`),
    coresRow: getLocalized(`빌드 코어 (${computeUnits}코어)`, `Build Cores (${computeUnits} cores)`, `ビルドコア (${computeUnits}コア)`),
    estimatedMonthly: getLocalized('월간 예상 견적', 'Estimated Monthly Total', '月間お見積り'),
    perMonth: getLocalized(' /월', ' /mo', ' /月'),
    downloadQuote: getLocalized('견적서 다운로드', 'Download Quote', '見積書をダウンロード'),
  };

  return (
    <Section spacing="none" className="atom-u-overflow-hidden atom-u-transition-colors">
      <div className="atom-u-p-5 atom-u-sm-p-6 atom-u-grid atom-u-grid-cols-1 atom-u-lg-grid-cols-12 atom-u-gap-6">
        {/* Sliders Input Panel composed with UI Slider */}
        <div className="atom-u-lg-col-span-7 atom-u-space-y-5">
          {/* Slider 1: Team Members */}
          <div className="atom-u-space-y-2">
            <div className="atom-u-flex atom-u-justify-between atom-u-items-center atom-u-text-xs">
              <span className="atom-u-font-medium atom-u-text-text-primary atom-u-flex atom-u-items-center atom-u-gap-1-5">
                <Users className="atom-u-w-3-5 atom-u-h-3-5 atom-u-text-accent-primary" />
                <span>{t.teamMembers}</span>
              </span>
              <span className="atom-u-font-mono atom-u-font-semibold atom-u-text-xs atom-u-px-2 atom-u-py-0-5 atom-u-rounded-radius-sm atom-u-border atom-u-border-border-subtle atom-u-bg-bg-secondary">
                {t.membersBadge}
              </span>
            </div>
            <Slider
              min={1}
              max={100}
              value={teamMembers}
              onChange={(val) => setTeamMembers(val)}
            />
            <div className="atom-u-flex atom-u-justify-between atom-u-text-11px atom-u-text-text-secondary">
              <span>{t.minMembers}</span>
              <span>{t.maxMembers}</span>
            </div>
          </div>

          {/* Slider 2: Storage */}
          <div className="atom-u-space-y-2">
            <div className="atom-u-flex atom-u-justify-between atom-u-items-center atom-u-text-xs">
              <span className="atom-u-font-medium atom-u-text-text-primary atom-u-flex atom-u-items-center atom-u-gap-1-5">
                <HardDrive className="atom-u-w-3-5 atom-u-h-3-5 atom-u-text-accent-primary" />
                <span>{t.cloudStorage}</span>
              </span>
              <span className="atom-u-font-mono atom-u-font-semibold atom-u-text-xs atom-u-px-2 atom-u-py-0-5 atom-u-rounded-radius-sm atom-u-border atom-u-border-border-subtle atom-u-bg-bg-secondary">
                {storageGb} GB
              </span>
            </div>
            <Slider
              min={10}
              max={1000}
              step={10}
              value={storageGb}
              onChange={(val) => setStorageGb(val)}
            />
            <div className="atom-u-flex atom-u-justify-between atom-u-text-11px atom-u-text-text-secondary">
              <span>10 GB</span>
              <span>1 TB</span>
            </div>
          </div>

          {/* Slider 3: Compute */}
          <div className="atom-u-space-y-2">
            <div className="atom-u-flex atom-u-justify-between atom-u-items-center atom-u-text-xs">
              <span className="atom-u-font-medium atom-u-text-text-primary atom-u-flex atom-u-items-center atom-u-gap-1-5">
                <Cpu className="atom-u-w-3-5 atom-u-h-3-5 atom-u-text-accent-primary" />
                <span>{t.buildCores}</span>
              </span>
              <span className="atom-u-font-mono atom-u-font-semibold atom-u-text-xs atom-u-px-2 atom-u-py-0-5 atom-u-rounded-radius-sm atom-u-border atom-u-border-border-subtle atom-u-bg-bg-secondary">
                {computeUnits} Core
              </span>
            </div>
            <Slider
              min={1}
              max={16}
              value={computeUnits}
              onChange={(val) => setComputeUnits(val)}
            />
            <div className="atom-u-flex atom-u-justify-between atom-u-text-11px atom-u-text-text-secondary">
              <span>1 Core</span>
              <span>16 Core</span>
            </div>
          </div>
        </div>

        {/* Calculation Summary Card composed with Card & Button */}
        <Card className="atom-u-lg-col-span-5 atom-u-p-5 atom-u-bg-bg-secondary-30 atom-u-flex atom-u-flex-col atom-u-justify-between atom-u-space-y-4">
          <div className="atom-u-space-y-2-5 atom-u-text-xs">
            <div className="atom-u-font-semibold atom-u-text-text-primary">{t.costBreakdown}</div>
            <div className="atom-u-flex atom-u-justify-between atom-u-text-text-secondary">
              <span>{t.teamSeats}</span>
              <span className="atom-u-font-medium atom-u-text-text-primary">₩{memberCost.toLocaleString()}</span>
            </div>
            <div className="atom-u-flex atom-u-justify-between atom-u-text-text-secondary">
              <span>{t.storageRow}</span>
              <span className="atom-u-font-medium atom-u-text-text-primary">₩{storageCost.toLocaleString()}</span>
            </div>
            <div className="atom-u-flex atom-u-justify-between atom-u-text-text-secondary">
              <span>{t.coresRow}</span>
              <span className="atom-u-font-medium atom-u-text-text-primary">₩{computeCost.toLocaleString()}</span>
            </div>
          </div>

          <div className="atom-u-pt-3 atom-u-border-t atom-u-border-border-subtle">
            <div className="atom-u-text-11px atom-u-text-text-secondary">{t.estimatedMonthly}</div>
            <div className="atom-u-flex atom-u-items-baseline atom-u-gap-1 atom-u-mt-0-5">
              <span className="atom-u-text-2xl atom-u-font-bold atom-u-tracking-tight atom-u-text-text-primary">
                ₩{totalCost.toLocaleString()}
              </span>
              <span className="atom-u-text-xs atom-u-text-text-secondary">{t.perMonth}</span>
            </div>
            <Button
              variant="primary"
              size="md"
              className="atom-u-w-full atom-u-mt-3 atom-u-text-xs"
            >
              {t.downloadQuote}
            </Button>
          </div>
        </Card>
      </div>
    </Section>
  );
}
