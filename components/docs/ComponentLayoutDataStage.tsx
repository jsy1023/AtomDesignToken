'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Badge,
  Button,
  Chart,
  Container,
  Grid,
  Navbar,
  NavbarActions,
  NavbarBrand,
  NavbarLink,
  NavbarNav,
  Offcanvas,
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarToggle,
  Stack,
  Toast,
} from '@/components/ui';
import {
  ComponentTypeSpec,
  PaletteVariable,
  StudioComponentDefinition,
} from '@/lib/data/studioData';
import { StudioLivePreview } from '@/components/studio/StudioLivePreview';
import {
  ExternalLink,
  Layers,
  LayoutDashboard,
  Palette,
  Settings,
  Users,
} from 'lucide-react';
import { ComponentCoreStage } from './ComponentInteractiveStage';

const CORE_STAGE_IDS = new Set([
  'layout-spacing',
  'color-status',
  'typography',
  'button',
  'input',
  'selection',
  'dialog',
  'sheet',
  'alert',
  'token-select',
  'tabs',
  'badge',
  'card',
  'table',
  'tree',
]);

export interface ComponentLayoutDataStageProps {
  componentId: string;
  studioCompId: string;
  locale: string;
  studioDef?: StudioComponentDefinition;
  compTypes: ComponentTypeSpec[];
  studioPalette: PaletteVariable[];
}

export function ComponentPreviewStage({
  componentId,
  studioCompId,
  locale,
  studioDef,
  compTypes,
  studioPalette,
}: ComponentLayoutDataStageProps) {
  const [navbarVariable, setNavbarVariable] = useState<'default' | 'floating'>('default');
  const [sidebarVariable, setSidebarVariable] = useState<'default' | 'floating'>('default');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [activeNavId, setActiveNavId] = useState('dash');

  if (CORE_STAGE_IDS.has(componentId)) {
    return (
      <ComponentCoreStage
        componentId={componentId}
        locale={locale}
        compTypes={compTypes}
        studioVariables={studioDef?.variables || []}
      />
    );
  }

  switch (componentId) {
    case 'container':
      return (
        <div className="w-full space-y-4">
          <Container size="sm" className="p-4 rounded-(--radius) border border-(--border-subtle) bg-(--bg-secondary)/50 text-center">
            <span className="text-sm font-mono text-(--text-secondary)">Container size=&quot;sm&quot; (640px)</span>
          </Container>
          <Container size="md" className="p-4 rounded-(--radius) border border-(--border-subtle) bg-(--bg-secondary)/50 text-center">
            <span className="text-sm font-mono text-(--text-secondary)">Container size=&quot;md&quot; (768px)</span>
          </Container>
          <Container size="lg" className="p-4 rounded-(--radius) border border-(--border-strong) bg-(--bg-secondary)/50 text-center">
            <span className="text-sm font-mono font-semibold text-(--text-primary)">Container size=&quot;lg&quot; (1024px)</span>
          </Container>
        </div>
      );

    case 'layout':
      return (
        <div className="w-full p-4 rounded-(--radius) border border-(--border-subtle) bg-(--bg-primary) space-y-4">
          <div className="text-sm font-semibold text-(--text-secondary) uppercase tracking-wider mb-2">
            {locale === 'ja' ? 'Stack & Grid トークン連携プレビュー' : locale === 'en' ? 'Stack & Grid Token Preview' : 'Stack & Grid 토큰 연동 프리뷰'}
          </div>
          <Stack gap="3">
            <div className="p-2.5 rounded-(--radius-sm) bg-(--bg-secondary) text-sm font-mono">
              {locale === 'ja' ? 'Stack gap="3" (12px) アイテム 1' : locale === 'en' ? 'Stack gap="3" (12px) Item 1' : 'Stack gap="3" (12px) 아이템 1'}
            </div>
            <div className="p-2.5 rounded-(--radius-sm) bg-(--bg-secondary) text-sm font-mono">
              {locale === 'ja' ? 'Stack gap="3" (12px) アイテム 2' : locale === 'en' ? 'Stack gap="3" (12px) Item 2' : 'Stack gap="3" (12px) 아이템 2'}
            </div>
          </Stack>
          <Grid cols={3} gap="2" className="mt-3">
            {['Col 1', 'Col 2', 'Col 3'].map((c) => (
              <div key={c} className="p-3 text-center rounded-(--radius-sm) border border-(--border-subtle) text-sm font-mono">{c}</div>
            ))}
          </Grid>
        </div>
      );

    case 'navbar':
      return (
        <div className="w-full flex flex-col gap-4 py-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-mono font-semibold text-(--text-secondary) uppercase tracking-wider">
              {locale === 'ja' ? 'ナビゲーションバー形式の切り替え' : locale === 'en' ? 'Navbar Variant Switcher' : '네비게이션 바 스타일 변수 선택'}
            </span>
            <div className="flex items-center gap-1 bg-(--bg-secondary) p-1 rounded-(--radius-sm) border border-(--border-subtle)">
              <Button type="button" size="sm" variant={navbarVariable === 'default' ? 'primary' : 'ghost'} onClick={() => setNavbarVariable('default')} className="px-2.5 py-1 text-xs font-medium h-auto">
                {locale === 'en' ? 'Standard Sticky' : locale === 'ja' ? '標準スティッキー (Standard)' : '표준 스티키 (Standard)'}
              </Button>
              <Button type="button" size="sm" variant={navbarVariable === 'floating' ? 'primary' : 'ghost'} onClick={() => setNavbarVariable('floating')} className="px-2.5 py-1 text-xs font-medium h-auto">
                {locale === 'en' ? 'Floating Pill' : locale === 'ja' ? 'フローティングピル (Floating Pill)' : '플로팅 필 (Floating Pill)'}
              </Button>
            </div>
          </div>

          <div className="p-4 rounded-(--radius) bg-(--bg-secondary)/40 border border-(--border-subtle)">
            <Navbar key={navbarVariable} variable={navbarVariable} bordered blur className={navbarVariable === 'floating' ? 'max-w-4xl mx-auto rounded-full shadow-md' : 'rounded-(--radius-sm)'}>
              <NavbarBrand href="#brand">
                <div className="w-7 h-7 rounded-lg bg-(--atom-color-primary,var(--accent-primary)) text-white flex items-center justify-center font-bold text-xs shadow-xs">AT</div>
                <span className="font-bold text-sm">AtomSystem</span>
              </NavbarBrand>
              <NavbarNav>
                {[
                  { id: 'dash', label: locale === 'en' ? 'Dashboard' : locale === 'ja' ? 'ダッシュボード' : '대시보드' },
                  { id: 'components', label: locale === 'en' ? 'Components' : locale === 'ja' ? 'コンポーネント' : '컴포넌트' },
                  { id: 'tokens', label: locale === 'en' ? 'Design Tokens' : locale === 'ja' ? 'デザイントークン' : '디자인 토큰' },
                ].map((n) => (
                  <NavbarLink key={n.id} href={`#${n.id}`} active={activeNavId === n.id} onClick={(e) => { e.preventDefault(); setActiveNavId(n.id); }}>
                    {n.label}
                  </NavbarLink>
                ))}
              </NavbarNav>
              <NavbarActions>
                <Button variant="outline" size="sm">{locale === 'en' ? 'Docs' : locale === 'ja' ? 'ドキュメント' : '문서 보기'}</Button>
                <Button variant="primary" size="sm">{locale === 'en' ? 'Get Started' : locale === 'ja' ? 'はじめる' : '시작하기'}</Button>
              </NavbarActions>
            </Navbar>
          </div>
        </div>
      );

    case 'sidebar':
      return (
        <div className="w-full flex flex-col gap-4 py-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-mono font-semibold text-(--text-secondary) uppercase tracking-wider">
              {locale === 'ja' ? 'サイドバーの展開/折りたたみ操作' : locale === 'en' ? 'Sidebar Expand / Collapse' : '사이드바 인터랙션 및 상태 제어'}
            </span>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)} className="text-xs">
                {isSidebarCollapsed
                  ? locale === 'en' ? 'Expand' : locale === 'ja' ? '展開する (Expand)' : '전체 펼치기 (Expand)'
                  : locale === 'en' ? 'Collapse' : locale === 'ja' ? '折りたたむ (Collapse)' : '슬림 접기 (Collapse)'}
              </Button>
              <div className="flex items-center gap-1 bg-(--bg-secondary) p-1 rounded-(--radius-sm) border border-(--border-subtle)">
                <Button type="button" size="sm" variant={sidebarVariable === 'default' ? 'primary' : 'ghost'} onClick={() => setSidebarVariable('default')} className="px-2.5 py-1 text-xs font-medium h-auto">
                  {locale === 'en' ? 'Enterprise (Default)' : locale === 'ja' ? 'エンタープライズ (Default)' : '엔터프라이즈 (Default)'}
                </Button>
                <Button type="button" size="sm" variant={sidebarVariable === 'floating' ? 'primary' : 'ghost'} onClick={() => setSidebarVariable('floating')} className="px-2.5 py-1 text-xs font-medium h-auto">
                  {locale === 'en' ? 'Floating Card' : locale === 'ja' ? 'フローティングカード (Floating)' : '플로팅 카드 (Floating)'}
                </Button>
              </div>
            </div>
          </div>

          <div className="h-96 w-full rounded-(--radius) bg-(--bg-secondary)/40 border border-(--border-subtle) flex overflow-hidden">
            <Sidebar collapsed={isSidebarCollapsed} variable={sidebarVariable} className={sidebarVariable === 'floating' ? 'm-3 rounded-(--radius) shadow-md border' : 'h-full'}>
              <SidebarHeader>
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-7 h-7 rounded-lg bg-(--atom-color-primary,var(--accent-primary)) text-white flex items-center justify-center font-bold text-xs shrink-0">AT</div>
                  {!isSidebarCollapsed && (
                    <div className="truncate">
                      <div className="font-bold text-xs text-(--text-primary)">Atom Console</div>
                      <div className="text-[10px] text-(--text-muted) font-mono">Workspace Pro</div>
                    </div>
                  )}
                </div>
                <SidebarToggle collapsed={isSidebarCollapsed} onToggle={() => setIsSidebarCollapsed(!isSidebarCollapsed)} />
              </SidebarHeader>

              <SidebarContent>
                <SidebarGroup>
                  <SidebarGroupLabel>{locale === 'en' ? 'Core Menu' : locale === 'ja' ? 'メインメニュー (Core)' : '메인 메뉴 (Core)'}</SidebarGroupLabel>
                  <SidebarMenu>
                    <SidebarMenuItem>
                      <SidebarMenuButton active={activeNavId === 'dash'} collapsed={isSidebarCollapsed} onClick={() => setActiveNavId('dash')} icon={<LayoutDashboard className="w-4 h-4" />} badge={<span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-white/20 text-white border border-white/30">Live</span>}>
                        {locale === 'en' ? 'Dashboard' : locale === 'ja' ? 'ダッシュボード' : '대시보드'}
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                    <SidebarMenuItem>
                      <SidebarMenuButton active={activeNavId === 'components'} collapsed={isSidebarCollapsed} onClick={() => setActiveNavId('components')} icon={<Layers className="w-4 h-4" />} badge={<Badge variant="neutral">35</Badge>}>
                        {locale === 'en' ? 'Component Library' : locale === 'ja' ? 'コンポーネントライブラリ' : '컴포넌트 라이브러리'}
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                    <SidebarMenuItem>
                      <SidebarMenuButton active={activeNavId === 'tokens'} collapsed={isSidebarCollapsed} onClick={() => setActiveNavId('tokens')} icon={<Palette className="w-4 h-4" />}>
                        {locale === 'en' ? 'Design Token Studio' : locale === 'ja' ? 'デザイントークンスタジオ' : '디자인 토큰 스튜디오'}
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  </SidebarMenu>
                </SidebarGroup>

                <SidebarGroup>
                  <SidebarGroupLabel>{locale === 'en' ? 'Administration' : locale === 'ja' ? '設定・管理 (Admin)' : '설정 및 관리 (Admin)'}</SidebarGroupLabel>
                  <SidebarMenu>
                    <SidebarMenuItem>
                      <SidebarMenuButton active={activeNavId === 'team'} collapsed={isSidebarCollapsed} onClick={() => setActiveNavId('team')} icon={<Users className="w-4 h-4" />}>
                        {locale === 'en' ? 'Team & Permissions' : locale === 'ja' ? 'メンバーと権限管理' : '팀원 및 권한 관리'}
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                    <SidebarMenuItem>
                      <SidebarMenuButton active={activeNavId === 'settings'} collapsed={isSidebarCollapsed} onClick={() => setActiveNavId('settings')} icon={<Settings className="w-4 h-4" />}>
                        {locale === 'en' ? 'Settings' : locale === 'ja' ? '環境設定' : '환경 설정'}
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  </SidebarMenu>
                </SidebarGroup>
              </SidebarContent>

              <SidebarFooter>
                {!isSidebarCollapsed ? (
                  <div className="flex items-center justify-between text-xs text-(--text-secondary)">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-6 h-6 rounded-full bg-(--atom-color-success)/20 text-(--atom-color-success) font-bold flex items-center justify-center text-[10px]">JS</div>
                      <span className="truncate font-medium">{locale === 'en' ? 'Admin' : locale === 'ja' ? '管理者 (Admin)' : '관리자 (Admin)'}</span>
                    </div>
                    <span className="font-mono text-[10px] text-(--text-muted)">v0.15</span>
                  </div>
                ) : (
                  <div className="w-6 h-6 rounded-full bg-(--atom-color-success)/20 text-(--atom-color-success) font-bold flex items-center justify-center text-[10px] mx-auto">JS</div>
                )}
              </SidebarFooter>
            </Sidebar>

            <div className="flex-1 p-6 flex flex-col items-center justify-center text-center gap-2 text-(--text-secondary)">
              <div className="w-10 h-10 rounded-full bg-(--accent-primary)/10 text-(--accent-primary) flex items-center justify-center font-bold">✓</div>
              <div className="font-bold text-sm text-(--text-primary)">
                {activeNavId === 'dash'
                  ? locale === 'en' ? 'Dashboard Viewer Active' : locale === 'ja' ? 'ダッシュボードビュー有効' : '대시보드 뷰어 활성화됨'
                  : activeNavId === 'components'
                  ? locale === 'en' ? 'Component Library Viewer Active' : locale === 'ja' ? 'コンポーネントライブラリビュー有効' : '컴포넌트 라이브러리 뷰어 활성화됨'
                  : activeNavId === 'tokens'
                  ? locale === 'en' ? 'Design Token Studio Viewer Active' : locale === 'ja' ? 'デザイントークンスタジオビュー有効' : '디자인 토큰 스튜디오 뷰어 활성화됨'
                  : locale === 'en' ? 'Admin Menu Viewer' : locale === 'ja' ? '管理メニュービュー' : '관리 메뉴 뷰어'}
              </div>
              <p className="text-xs text-(--text-muted) max-w-xs">
                {locale === 'en'
                  ? 'Clicking sidebar items smoothly transitions active state and responsive collapsed width using design tokens.'
                  : locale === 'ja'
                  ? 'サイドバー項目をクリックすると、トークンベースでアクティブ状態や折りたたみ幅がスムーズに切り替わります。'
                  : '사이드바 메뉴 클릭 시 active 상태 전환 및 접기/펼치기 반응형 너비가 토큰 기반으로 부드럽게 전환됩니다.'}
              </p>
            </div>
          </div>
        </div>
      );

    case 'chart':
      return (
        <div className="w-full max-w-xl py-2 flex flex-col gap-4">
          <Chart
            type="area"
            variant="primary"
            data={[
              { label: locale === 'en' ? 'Jan' : locale === 'ja' ? '1月' : '1월', value: 120 },
              { label: locale === 'en' ? 'Feb' : locale === 'ja' ? '2月' : '2월', value: 180 },
              { label: locale === 'en' ? 'Mar' : locale === 'ja' ? '3月' : '3월', value: 150 },
              { label: locale === 'en' ? 'Apr' : locale === 'ja' ? '4月' : '4월', value: 240 },
              { label: locale === 'en' ? 'May' : locale === 'ja' ? '5月' : '5월', value: 310 },
            ]}
            height={200}
          />
        </div>
      );

    case 'offcanvas':
      return (
        <div className="w-full max-w-md py-2">
          <Offcanvas
            isOpen={true}
            onClose={() => {}}
            inline={true}
            placement="right"
            title={locale === 'en' ? 'Detail Inspector' : locale === 'ja' ? '詳細インスペクター' : '상세정보 인스펙터'}
            description={locale === 'en' ? 'Edit detailed properties of the selected item.' : locale === 'ja' ? '選択した項目の詳細プロパティを編集します。' : '선택한 항목의 세부 속성을 편집합니다.'}
            footer={
              <div className="flex justify-end gap-2">
                <Button variant="secondary" size="sm">{locale === 'en' ? 'Cancel' : locale === 'ja' ? 'キャンセル' : '취소'}</Button>
                <Button variant="primary" size="sm">{locale === 'en' ? 'Apply' : locale === 'ja' ? '適用する' : '적용하기'}</Button>
              </div>
            }
          >
            <div className="space-y-3 py-2 text-xs">
              <div className="p-3 rounded-(--radius) bg-(--bg-secondary) space-y-1">
                <div className="font-semibold text-(--text-primary)">
                  {locale === 'en' ? 'Offcanvas Drawer' : locale === 'ja' ? 'オフキャンバスドロワー' : '오프캔버스 드로어'}
                </div>
                <div className="text-(--text-muted)">
                  {locale === 'en' ? 'Provides additional details while preserving the main screen context.' : locale === 'ja' ? 'メイン画面のコンテキストを保ったまま追加情報を表示します。' : '메인 화면의 컨텍스트를 유지하면서 추가 정보를 제공합니다.'}
                </div>
              </div>
            </div>
          </Offcanvas>
        </div>
      );

    case 'toast':
      return (
        <div className="w-full max-w-md py-2 flex flex-col gap-3">
          <Toast
            variant="success"
            title={locale === 'en' ? 'Saved' : locale === 'ja' ? '保存完了' : '저장 완료'}
            description={locale === 'en' ? 'Changes have been safely synced to the cloud.' : locale === 'ja' ? '変更内容がクラウドに安全に同期されました。' : '변경 사항이 안전하게 클라우드에 동기화되었습니다.'}
            inline={true}
            onClose={() => {}}
          />
          <Toast
            variant="action"
            title={locale === 'en' ? 'Item Deleted' : locale === 'ja' ? '項目を削除しました' : '항목 삭제됨'}
            description={locale === 'en' ? 'The selected project has been moved to trash.' : locale === 'ja' ? '選択したプロジェクトをゴミ箱に移動しました。' : '선택한 프로젝트가 휴지통으로 이동되었습니다.'}
            inline={true}
            action={{ label: locale === 'en' ? 'Undo' : locale === 'ja' ? '元に戻す' : '실행 취소', onClick: () => {} }}
            onClose={() => {}}
          />
        </div>
      );

    default:
      if (studioDef) {
        const activeVar = studioDef.variables[0];
        const activeType = compTypes[0];
        return (
          <div className="w-full max-w-md flex flex-col items-center gap-4 py-2">
            <div className="w-full flex items-center justify-between">
              <span className="text-xs font-mono font-semibold text-(--text-secondary) uppercase tracking-wider">Studio SSOT Synchronized Preview</span>
              <Link href={`/studio?component=${studioCompId}`} className="text-xs font-semibold text-(--accent-primary) hover:underline flex items-center gap-1">
                <span>{locale === 'en' ? 'Edit in Studio' : locale === 'ja' ? 'スタジオで編集' : '스튜디오에서 편집'}</span>
                <ExternalLink className="w-3 h-3" />
              </Link>
            </div>
            <StudioLivePreview
              componentId={studioDef.id}
              variable={activeVar}
              type={activeType}
              getPaletteValue={(palId) => studioPalette.find((p) => p.id === palId)?.value || `var(${palId})`}
            />
          </div>
        );
      }
      return null;
  }
}
