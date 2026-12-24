'use client';

import React, { useEffect, useState } from 'react';
import {
  Avatar,
  Badge,
  Button,
  Card,
  Chart,
  Input,
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../ui';
import {
  BarChart3,
  Bell,
  FolderKanban,
  LayoutDashboard,
  Search,
  Settings,
  Users,
} from 'lucide-react';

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

function getCopy(locale: BlockLocale) {
  const getLocalized = (ko: string, en: string, ja: string) => ({ ko, en, ja }[locale]);
  return {
    brand: getLocalized('Atom 콘솔', 'Atom Console', 'Atom コンソール'),
    nav: [
      getLocalized('대시보드', 'Dashboard', 'ダッシュボード'),
      getLocalized('프로젝트', 'Projects', 'プロジェクト'),
      getLocalized('멤버', 'Members', 'メンバー'),
      getLocalized('리포트', 'Reports', 'レポート'),
      getLocalized('설정', 'Settings', '設定'),
    ],
    title: getLocalized('대시보드', 'Dashboard', 'ダッシュボード'),
    subtitle: getLocalized('오늘의 핵심 지표와 최근 활동을 한눈에 확인하세요.', 'Today’s key metrics and recent activity at a glance.', '本日の主要指標と最近のアクティビティを一目で確認できます。'),
    search: getLocalized('프로젝트 검색', 'Search projects', 'プロジェクトを検索'),
    notifications: getLocalized('알림', 'Notifications', '通知'),
    kpis: [
      {
        label: getLocalized('월간 반복 매출', 'Monthly recurring revenue', '月次経常収益'),
        value: getLocalized('₩48,250,000', '$36,480', '¥5,420,000'),
        change: getLocalized('+18.4%', '+18.4%', '+18.4%'),
        positive: true,
      },
      {
        label: getLocalized('활성 사용자', 'Active users', 'アクティブユーザー'),
        value: getLocalized('49,210명', '49,210', '49,210人'),
        change: getLocalized('+12.6%', '+12.6%', '+12.6%'),
        positive: true,
      },
      {
        label: getLocalized('전환율', 'Conversion rate', '転換率'),
        value: getLocalized('4.92%', '4.92%', '4.92%'),
        change: getLocalized('-0.3%', '-0.3%', '-0.3%'),
        positive: false,
      },
      {
        label: getLocalized('API 가동률', 'API uptime', 'API稼働率'),
        value: getLocalized('99.98%', '99.98%', '99.98%'),
        change: getLocalized('+0.02%', '+0.02%', '+0.02%'),
        positive: true,
      },
    ],
    chartTitle: getLocalized('주간 활성 사용자', 'Weekly active users', '週間アクティブユーザー'),
    periods: [
      getLocalized('7일', '7 days', '7日'),
      getLocalized('30일', '30 days', '30日'),
    ],
    activityTitle: getLocalized('최근 활동', 'Recent activity', '最近のアクティビティ'),
    columns: [
      getLocalized('프로젝트', 'Project', 'プロジェクト'),
      getLocalized('담당자', 'Owner', '担当者'),
      getLocalized('상태', 'Status', '状態'),
    ],
    rows: [
      {
        project: getLocalized('토큰 스튜디오', 'Token studio', 'トークンスタジオ'),
        owner: getLocalized('김수영', 'Suyoung Kim', 'キム・スヨン'),
        status: getLocalized('진행 중', 'In progress', '進行中'),
        variant: getLocalized('primary', 'primary', 'primary'),
      },
      {
        project: getLocalized('블록 쇼케이스', 'Block showcase', 'ブロックショーケース'),
        owner: getLocalized('이연재', 'Yeonjae Lee', 'イ・ヨンジェ'),
        status: getLocalized('검토 중', 'In review', 'レビュー中'),
        variant: getLocalized('warning', 'warning', 'warning'),
      },
      {
        project: getLocalized('Figma 이관', 'Figma handoff', 'Figma移管'),
        owner: getLocalized('박영춘', 'Youngchun Park', 'パク・ヨンチュン'),
        status: getLocalized('완료', 'Done', '完了'),
        variant: getLocalized('success', 'success', 'success'),
      },
      {
        project: getLocalized('테마 프리셋', 'Theme presets', 'テーマプリセット'),
        owner: getLocalized('윤서빈', 'Seobin Yoon', 'ユン・ソビン'),
        status: getLocalized('진행 중', 'In progress', '進行中'),
        variant: getLocalized('primary', 'primary', 'primary'),
      },
    ],
    userName: getLocalized('김수영', 'Suyoung Kim', 'キム・スヨン'),
    userRole: getLocalized('프로덕트 디자이너', 'Product designer', 'プロダクトデザイナー'),
  };
}

const NAV_ICONS = [LayoutDashboard, FolderKanban, Users, BarChart3, Settings];

const CHART_DATA = [
  [
    { label: 'Mon', value: 42 },
    { label: 'Tue', value: 55 },
    { label: 'Wed', value: 48 },
    { label: 'Thu', value: 63 },
    { label: 'Fri', value: 58 },
    { label: 'Sat', value: 71 },
    { label: 'Sun', value: 79 },
  ],
  [
    { label: 'W1', value: 38 },
    { label: 'W2', value: 47 },
    { label: 'W3', value: 52 },
    { label: 'W4', value: 66 },
    { label: 'W5', value: 61 },
    { label: 'W6', value: 74 },
    { label: 'W7', value: 82 },
    { label: 'W8', value: 79 },
  ],
];

export function DashboardShellBlock({ locale: localeProp }: { locale?: BlockLocale } = {}) {
  const locale = useBlockLocale(localeProp);
  const copy = getCopy(locale);
  const [activeNav, setActiveNav] = useState(0);
  const [period, setPeriod] = useState(0);

  return (
    <div className="atom-u-flex atom-u-overflow-hidden atom-u-rounded-radius atom-u-border atom-u-border-border-subtle atom-u-bg-bg-primary atom-u-text-text-primary">
      <Sidebar size="sm" locale={locale} className="atom-u-hidden atom-u-sm-flex">
        <SidebarHeader>
          <span className="atom-u-text-sm atom-u-font-bold atom-u-text-text-primary">{copy.brand}</span>
          <Badge variant="primary">Pro</Badge>
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarMenu>
              {copy.nav.map((label, index) => {
                const Icon = NAV_ICONS[index];
                return (
                  <SidebarMenuItem key={label}>
                    <SidebarMenuButton
                      active={activeNav === index}
                      icon={<Icon className="atom-u-w-4 atom-u-h-4" />}
                      onClick={() => setActiveNav(index)}
                    >
                      {label}
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter>
          <div className="atom-u-flex atom-u-items-center atom-u-gap-2-5 atom-u-min-w-0">
            <Avatar fallback="SY" size="sm" status="online" locale={locale} />
            <div className="atom-u-min-w-0">
              <div className="atom-u-text-xs atom-u-font-semibold atom-u-text-text-primary atom-u-truncate">
                {copy.userName}
              </div>
              <div className="atom-u-text-xs atom-u-text-text-muted atom-u-truncate">{copy.userRole}</div>
            </div>
          </div>
        </SidebarFooter>
      </Sidebar>

      <div className="atom-u-flex-1 atom-u-min-w-0 atom-u-flex atom-u-flex-col">
        <div className="atom-u-flex atom-u-flex-wrap atom-u-items-center atom-u-justify-between atom-u-gap-3 atom-u-px-4 atom-u-py-3 atom-u-border-b atom-u-border-border-subtle">
          <div className="atom-u-min-w-0">
            <div className="atom-u-text-base atom-u-font-bold atom-u-text-text-primary">{copy.title}</div>
            <div className="atom-u-text-xs atom-u-text-text-secondary">{copy.subtitle}</div>
          </div>
          <div className="atom-u-flex atom-u-items-center atom-u-gap-2">
            <Input
              type="search"
              locale={locale}
              aria-label={copy.search}
              placeholder={copy.search}
              leftIcon={<Search className="atom-u-w-3-5 atom-u-h-3-5" />}
              className="atom-u-w-48"
            />
            <Button variant="secondary" size="sm" aria-label={copy.notifications}>
              <Bell className="atom-u-w-4 atom-u-h-4" />
            </Button>
          </div>
        </div>

        <div className="atom-u-p-4 atom-u-space-y-4 atom-u-bg-bg-secondary-40">
          <div className="atom-u-grid atom-u-grid-cols-1 atom-u-sm-grid-cols-2 atom-u-lg-grid-cols-4 atom-u-gap-3">
            {copy.kpis.map((kpi) => (
              <Card key={kpi.label} className="atom-u-p-4">
                <div className="atom-u-text-xs atom-u-font-medium atom-u-text-text-muted">{kpi.label}</div>
                <div className="atom-u-flex atom-u-flex-wrap atom-u-items-center atom-u-justify-between atom-u-gap-2 atom-u-mt-1">
                  <span className="atom-u-text-xl atom-u-font-bold atom-u-text-text-primary atom-u-truncate">{kpi.value}</span>
                  <Badge variant={kpi.positive ? 'success' : 'destructive'} className="atom-u-whitespace-nowrap atom-u-shrink-0">{kpi.change}</Badge>
                </div>
              </Card>
            ))}
          </div>

          <div className="atom-u-grid atom-u-grid-cols-1 atom-u-lg-grid-cols-12 atom-u-gap-3">
            <Card className="atom-u-p-4 atom-u-lg-col-span-7">
              <div className="atom-u-flex atom-u-items-center atom-u-justify-between atom-u-gap-2 atom-u-mb-2">
                <span className="atom-u-text-sm atom-u-font-semibold atom-u-text-text-primary">
                  {copy.chartTitle}
                </span>
                <div className="atom-u-flex atom-u-gap-1">
                  {copy.periods.map((label, index) => (
                    <Button
                      key={label}
                      variant={period === index ? 'primary' : 'secondary'}
                      size="sm"
                      aria-pressed={period === index}
                      onClick={() => setPeriod(index)}
                    >
                      {label}
                    </Button>
                  ))}
                </div>
              </div>
              <Chart data={CHART_DATA[period]} type="area" height={180} locale={locale} />
            </Card>

            <Card className="atom-u-p-4 atom-u-lg-col-span-5">
              <div className="atom-u-text-sm atom-u-font-semibold atom-u-text-text-primary atom-u-mb-2">
                {copy.activityTitle}
              </div>
              <Table locale={locale}>
                <TableHeader>
                  <TableRow>
                    {copy.columns.map((column) => (
                      <TableHead key={column}>{column}</TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {copy.rows.map((row) => (
                    <TableRow key={row.project}>
                      <TableCell>{row.project}</TableCell>
                      <TableCell>{row.owner}</TableCell>
                      <TableCell>
                        <Badge variant={row.variant}>{row.status}</Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
