'use client';

import React, { useState } from 'react';
import { useLocale } from 'next-intl';
import { Card, Button, Slider } from '../ui';
import {
  Users,
  HardDrive,
  Cpu,
  FileSpreadsheet,
} from 'lucide-react';

type Locale = 'ko' | 'en' | 'ja';

export function SliderShowcaseBlock() {
  const rawLocale = useLocale();
  const locale: Locale = rawLocale === 'ko' || rawLocale === 'ja' || rawLocale === 'en' ? rawLocale : 'en';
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
    <Card className="overflow-hidden transition-colors">
      <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Sliders Input Panel composed with UI Slider */}
        <div className="lg:col-span-7 space-y-5">
          {/* Slider 1: Team Members */}
          <div className="space-y-2">
            <div className="flex justify-between items-center text-xs">
              <span className="font-medium text-(--text-primary) flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-(--accent-primary)" />
                <span>{t.teamMembers}</span>
              </span>
              <span className="font-mono font-semibold text-xs px-2 py-0.5 rounded-(--radius-sm) border border-(--border-subtle) bg-(--bg-secondary)">
                {t.membersBadge}
              </span>
            </div>
            <Slider
              min={1}
              max={100}
              value={teamMembers}
              onChange={(val) => setTeamMembers(val)}
            />
            <div className="flex justify-between text-[11px] text-(--text-secondary)">
              <span>{t.minMembers}</span>
              <span>{t.maxMembers}</span>
            </div>
          </div>

          {/* Slider 2: Storage */}
          <div className="space-y-2">
            <div className="flex justify-between items-center text-xs">
              <span className="font-medium text-(--text-primary) flex items-center gap-1.5">
                <HardDrive className="w-3.5 h-3.5 text-(--accent-primary)" />
                <span>{t.cloudStorage}</span>
              </span>
              <span className="font-mono font-semibold text-xs px-2 py-0.5 rounded-(--radius-sm) border border-(--border-subtle) bg-(--bg-secondary)">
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
            <div className="flex justify-between text-[11px] text-(--text-secondary)">
              <span>10 GB</span>
              <span>1 TB</span>
            </div>
          </div>

          {/* Slider 3: Compute */}
          <div className="space-y-2">
            <div className="flex justify-between items-center text-xs">
              <span className="font-medium text-(--text-primary) flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-(--accent-primary)" />
                <span>{t.buildCores}</span>
              </span>
              <span className="font-mono font-semibold text-xs px-2 py-0.5 rounded-(--radius-sm) border border-(--border-subtle) bg-(--bg-secondary)">
                {computeUnits} Core
              </span>
            </div>
            <Slider
              min={1}
              max={16}
              value={computeUnits}
              onChange={(val) => setComputeUnits(val)}
            />
            <div className="flex justify-between text-[11px] text-(--text-secondary)">
              <span>1 Core</span>
              <span>16 Core</span>
            </div>
          </div>
        </div>

        {/* Calculation Summary Card composed with Card & Button */}
        <Card className="lg:col-span-5 p-5 bg-(--bg-secondary)/30 flex flex-col justify-between space-y-4">
          <div className="space-y-2.5 text-xs">
            <div className="font-semibold text-(--text-primary)">{t.costBreakdown}</div>
            <div className="flex justify-between text-(--text-secondary)">
              <span>{t.teamSeats}</span>
              <span className="font-medium text-(--text-primary)">₩{memberCost.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-(--text-secondary)">
              <span>{t.storageRow}</span>
              <span className="font-medium text-(--text-primary)">₩{storageCost.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-(--text-secondary)">
              <span>{t.coresRow}</span>
              <span className="font-medium text-(--text-primary)">₩{computeCost.toLocaleString()}</span>
            </div>
          </div>

          <div className="pt-3 border-t border-(--border-subtle)">
            <div className="text-[11px] text-(--text-secondary)">{t.estimatedMonthly}</div>
            <div className="flex items-baseline gap-1 mt-0.5">
              <span className="text-2xl font-bold tracking-tight text-(--text-primary)">
                ₩{totalCost.toLocaleString()}
              </span>
              <span className="text-xs text-(--text-secondary)">{t.perMonth}</span>
            </div>
            <Button
              variant="primary"
              size="md"
              className="w-full mt-3 text-xs"
            >
              {t.downloadQuote}
            </Button>
          </div>
        </Card>
      </div>
    </Card>
  );
}
