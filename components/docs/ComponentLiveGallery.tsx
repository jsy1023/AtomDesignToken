'use client';

import React, { useMemo, useRef, useState } from 'react';
import { Check, Copy, Search } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { useI18n } from '@/lib/i18n';
import { ATOM_VERSION } from '@/lib/version';
import {
  Accordion,
  Alert,
  Avatar,
  Badge,
  BottomNav,
  Breadcrumb,
  Button,
  Calendar,
  Card,
  Chart,
  Checkbox,
  Combobox,
  CommandPalette,
  Container,
  DatePicker,
  DropdownMenu,
  Eyebrow,
  Heading,
  Input,
  Layout,
  Media,
  Footer,
  Section,
  Split,
  Grid,
  Stack,
  Modal,
  Nav,
  NavItem,
  NavLink,
  Navbar,
  NavbarActions,
  NavbarBrand,
  NavbarLink,
  NavbarNav,
  Offcanvas,
  Pagination,
  Progress,
  RadioGroup,
  Rating,
  Select,
  Separator,
  Sheet,
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  Skeleton,
  Slider,
  Stepper,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Tabs,
  TabsList,
  TabsTrigger,
  Text,
  Textarea,
  ThemeSwitcher,
  Toast,
  ToggleGroup,
  TokenSelect,
  Tooltip,
  Tree,
} from '@/components/ui';

/** Every component registered in atom.manifest.json. Kept in sync by
 * tests/componentLiveGallery.test.ts — a new manifest component without a
 * live preview fails that test instead of silently missing from /components. */
export const LIVE_GALLERY_IDS = [
  'accordion',
  'alert',
  'avatar',
  'badge',
  'bottom-nav',
  'breadcrumb',
  'button',
  'calendar',
  'card',
  'chart',
  'checkbox',
  'combobox',
  'command-palette',
  'container',
  'date-picker',
  'dropdown-menu',
  'eyebrow',
  'heading',
  'input',
  'layout',
  'media',
  'footer',
  'section',
  'split',
  'grid',
  'stack',
  'modal',
  'nav',
  'navbar',
  'offcanvas',
  'pagination',
  'progress',
  'radio',
  'rating',
  'select',
  'separator',
  'sheet',
  'sidebar',
  'skeleton',
  'slider',
  'stepper',
  'switch',
  'table',
  'tabs',
  'text',
  'textarea',
  'theme-switcher',
  'toast',
  'toggle-group',
  'token-select',
  'tooltip',
  'tree',
] as const;

export type LiveGalleryId = (typeof LIVE_GALLERY_IDS)[number];
export type LiveGalleryCategory = 'form' | 'feedback' | 'navigation' | 'data' | 'layout' | 'overlay';

const COMPONENT_META: Record<LiveGalleryId, { name: string; category: LiveGalleryCategory }> = {
  accordion: { name: 'Accordion', category: 'data' },
  alert: { name: 'Alert', category: 'feedback' },
  avatar: { name: 'Avatar', category: 'data' },
  badge: { name: 'Badge', category: 'feedback' },
  'bottom-nav': { name: 'BottomNav', category: 'navigation' },
  breadcrumb: { name: 'Breadcrumb', category: 'navigation' },
  button: { name: 'Button', category: 'form' },
  calendar: { name: 'Calendar', category: 'data' },
  card: { name: 'Card', category: 'layout' },
  chart: { name: 'Chart', category: 'data' },
  checkbox: { name: 'Checkbox', category: 'form' },
  combobox: { name: 'Combobox', category: 'form' },
  'command-palette': { name: 'CommandPalette', category: 'overlay' },
  container: { name: 'Container', category: 'layout' },
  'date-picker': { name: 'DatePicker', category: 'form' },
  'dropdown-menu': { name: 'DropdownMenu', category: 'navigation' },
  eyebrow: { name: 'Eyebrow', category: 'layout' },
  heading: { name: 'Heading', category: 'layout' },
  input: { name: 'Input', category: 'form' },
  layout: { name: 'Layout', category: 'layout' },
  media: { name: 'Media', category: 'layout' },
  footer: { name: 'Footer', category: 'layout' },
  section: { name: 'Section', category: 'layout' },
  split: { name: 'Split', category: 'layout' },
  grid: { name: 'Grid', category: 'layout' },
  stack: { name: 'Stack', category: 'layout' },
  modal: { name: 'Modal', category: 'overlay' },
  nav: { name: 'Nav', category: 'navigation' },
  navbar: { name: 'Navbar', category: 'navigation' },
  offcanvas: { name: 'Offcanvas', category: 'overlay' },
  pagination: { name: 'Pagination', category: 'navigation' },
  progress: { name: 'Progress', category: 'feedback' },
  radio: { name: 'Radio', category: 'form' },
  rating: { name: 'Rating', category: 'form' },
  select: { name: 'Select', category: 'form' },
  separator: { name: 'Separator', category: 'layout' },
  sheet: { name: 'Sheet', category: 'overlay' },
  sidebar: { name: 'Sidebar', category: 'navigation' },
  skeleton: { name: 'Skeleton', category: 'feedback' },
  slider: { name: 'Slider', category: 'form' },
  stepper: { name: 'Stepper', category: 'navigation' },
  switch: { name: 'Switch', category: 'form' },
  table: { name: 'Table', category: 'data' },
  tabs: { name: 'Tabs', category: 'navigation' },
  text: { name: 'Text', category: 'layout' },
  textarea: { name: 'Textarea', category: 'form' },
  'theme-switcher': { name: 'ThemeSwitcher', category: 'form' },
  toast: { name: 'Toast', category: 'feedback' },
  'toggle-group': { name: 'ToggleGroup', category: 'form' },
  'token-select': { name: 'TokenSelect', category: 'form' },
  tooltip: { name: 'Tooltip', category: 'feedback' },
  tree: { name: 'Tree', category: 'data' },
};

const CATEGORIES: Array<'all' | LiveGalleryCategory> = [
  'all',
  'form',
  'feedback',
  'navigation',
  'data',
  'layout',
  'overlay',
];

export function ComponentLiveGallery() {
  const { locale } = useI18n();
  const L = (text: { ko: string; en: string; ja: string }) => text[locale as 'ko' | 'en' | 'ja'] ?? text.en;
  const [category, setCategory] = useState<'all' | LiveGalleryCategory>('all');
  const [query, setQuery] = useState('');
  const [copiedId, setCopiedId] = useState<LiveGalleryId | null>(null);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [tab, setTab] = useState('all');
  const [checked, setChecked] = useState(true);
  const [rating, setRating] = useState(4);
  const [toggle, setToggle] = useState('day');
  const [nav, setNav] = useState('today');
  const [navPreview, setNavPreview] = useState('overview');
  const [paletteOpen, setPaletteOpen] = useState(false);

  const categoryLabel = (id: 'all' | LiveGalleryCategory) =>
    ({
      all: L({ ko: '전체', en: 'All', ja: 'すべて' }),
      form: L({ ko: '폼', en: 'Form', ja: 'フォーム' }),
      feedback: L({ ko: '피드백', en: 'Feedback', ja: 'フィードバック' }),
      navigation: L({ ko: '탐색', en: 'Navigation', ja: 'ナビゲーション' }),
      data: L({ ko: '데이터', en: 'Data', ja: 'データ' }),
      layout: L({ ko: '레이아웃', en: 'Layout', ja: 'レイアウト' }),
      overlay: L({ ko: '오버레이', en: 'Overlay', ja: 'オーバーレイ' }),
    })[id];

  const visibleIds = useMemo(() => {
    const q = query.trim().toLowerCase();
    return LIVE_GALLERY_IDS.filter((id) => {
      if (category !== 'all' && COMPONENT_META[id].category !== category) return false;
      if (!q) return true;
      return (
        id.includes(q) ||
        COMPONENT_META[id].name.toLowerCase().includes(q) ||
        COMPONENT_META[id].category.includes(q)
      );
    });
  }, [category, query]);

  const copyAddCommand = async (id: LiveGalleryId) => {
    try {
      await navigator.clipboard.writeText(`npx atomsystem add ${id}`);
    } catch {
      return;
    }
    setCopiedId(id);
    if (copyTimer.current) clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => setCopiedId(null), 1600);
  };

  const previews: Record<LiveGalleryId, React.ReactNode> = {
    accordion: (
      <Accordion
        items={[
          { id: 'a', title: L({ ko: '질문 1', en: 'Question 1', ja: '質問 1' }), content: L({ ko: '답변 내용입니다.', en: 'Answer text.', ja: '回答内容です。' }) },
          { id: 'b', title: L({ ko: '질문 2', en: 'Question 2', ja: '質問 2' }), content: L({ ko: '두 번째 답변입니다.', en: 'Second answer.', ja: '2つ目の回答です。' }) },
        ]}
      />
    ),
    alert: <Alert variant="info" title={L({ ko: '안내', en: 'Notice', ja: 'お知らせ' })} description={L({ ko: '변경 사항은 저장 후 적용됩니다.', en: 'Changes apply after saving.', ja: '変更は保存後に適用されます。' })} />,
    avatar: <Avatar fallback={L({ ko: '정', en: 'J', ja: 'J' })} />,
    badge: (
      <div className="flex flex-wrap gap-2">
        <Badge variant="active">{L({ ko: '활성', en: 'Active', ja: '有効' })}</Badge>
        <Badge variant="success">{L({ ko: '완료', en: 'Done', ja: '完了' })}</Badge>
        <Badge variant="warning">{L({ ko: '주의', en: 'Warning', ja: '注意' })}</Badge>
      </div>
    ),
    'bottom-nav': (
      // BottomNav is a fixed bottom bar; the transformed wrapper makes it
      // anchor to this preview box instead of covering the viewport.
      <div
        className="relative h-20 overflow-hidden border border-(--border-subtle) rounded-(--radius-sm) bg-(--bg-primary)"
        style={{ transform: 'translateZ(0)' }}
      >
        <BottomNav
          items={[
            { id: 'today', label: L({ ko: '오늘', en: 'Today', ja: '今日' }) },
            { id: 'add', label: L({ ko: '추가', en: 'Add', ja: '追加' }) },
            { id: 'stats', label: L({ ko: '통계', en: 'Stats', ja: '統計' }) },
          ]}
          value={nav}
          onValueChange={setNav}
        />
      </div>
    ),
    breadcrumb: <Breadcrumb items={[{ label: L({ ko: '홈', en: 'Home', ja: 'ホーム' }) }, { label: L({ ko: '설정', en: 'Settings', ja: '設定' }) }]} />,
    button: (
      <div className="flex flex-wrap gap-2">
        <Button variant="primary">{L({ ko: '저장하기', en: 'Save', ja: '保存' })}</Button>
        <Button variant="secondary" componentType="outline">
          {L({ ko: '취소', en: 'Cancel', ja: 'キャンセル' })}
        </Button>
      </div>
    ),
    calendar: <Calendar />,
    card: (
      <Card>
        <Badge variant="success">{L({ ko: '진행 중', en: 'In progress', ja: '進行中' })}</Badge>
        <p className="mt-2 text-sm text-(--text-secondary)">
          {L({ ko: '카드 안에 실제 컴포넌트가 들어갑니다.', en: 'Real components inside the card.', ja: 'カード内に実際のコンポーネントが入ります。' })}
        </p>
      </Card>
    ),
    chart: (
      <Chart
        type="bar"
        height={160}
        data={[
          { label: L({ ko: '월', en: 'Mon', ja: '月' }), value: 42 },
          { label: L({ ko: '화', en: 'Tue', ja: '火' }), value: 68 },
          { label: L({ ko: '수', en: 'Wed', ja: '水' }), value: 55 },
          { label: L({ ko: '목', en: 'Thu', ja: '木' }), value: 81 },
        ]}
      />
    ),
    checkbox: <Checkbox label={L({ ko: '매일 반복', en: 'Repeat daily', ja: '毎日繰り返す' })} checked={checked} onChange={() => setChecked(!checked)} />,
    combobox: (
      <Combobox
        options={[
          { value: 'seoul', label: L({ ko: '서울', en: 'Seoul', ja: 'ソウル' }) },
          { value: 'busan', label: L({ ko: '부산', en: 'Busan', ja: '釜山' }) },
        ]}
        placeholder={L({ ko: '도시 검색', en: 'Search city', ja: '都市検索' })}
      />
    ),
    'command-palette': (
      <>
        <Button variant="secondary" componentType="outline" onClick={() => setPaletteOpen(true)}>
          {L({ ko: '명령 팔레트 열기', en: 'Open command palette', ja: 'コマンドパレットを開く' })}
        </Button>
        <CommandPalette
          open={paletteOpen}
          onOpenChange={setPaletteOpen}
          onSelect={() => setPaletteOpen(false)}
          placeholder={L({ ko: '명령 검색…', en: 'Search commands…', ja: 'コマンド検索…' })}
          emptyText={L({ ko: '결과가 없습니다', en: 'No results', ja: '結果がありません' })}
          items={LIVE_GALLERY_IDS.slice(0, 8).map((id) => ({
            id,
            label: COMPONENT_META[id].name,
            hint: `npx atomsystem add ${id}`,
          }))}
        />
      </>
    ),
    container: (
      <Container size="sm" className="border border-dashed border-(--border-strong) rounded-(--radius-sm) py-3 text-sm text-(--text-secondary)">
        {L({ ko: '최대 너비와 거터를 토큰으로 제한합니다.', en: 'Max width and gutters come from tokens.', ja: '最大幅とガターはトークンで制限します。' })}
      </Container>
    ),
    'date-picker': <DatePicker label={L({ ko: '날짜', en: 'Date', ja: '日付' })} />,
    'dropdown-menu': (
      <DropdownMenu
        trigger={L({ ko: '메뉴', en: 'Menu', ja: 'メニュー' })}
        items={[
          { id: 'edit', label: L({ ko: '수정', en: 'Edit', ja: '編集' }) },
          { id: 'delete', label: L({ ko: '삭제', en: 'Delete', ja: '削除' }) },
        ]}
      />
    ),
    input: <Input placeholder={L({ ko: '이메일을 입력하세요', en: 'Enter your email', ja: 'メールを入力' })} />,
    layout: (
      <Layout className="border border-(--border-subtle) rounded-(--radius-sm) overflow-hidden">
        <Layout.Header className="px-3 py-2 border-b border-(--border-subtle) text-sm font-medium text-(--text-primary)">
          {L({ ko: '헤더', en: 'Header', ja: 'ヘッダー' })}
        </Layout.Header>
        <Layout.Content className="px-3 py-3 text-sm text-(--text-secondary)">
          {L({ ko: '본문 영역', en: 'Content area', ja: 'コンテンツ領域' })}
        </Layout.Content>
        <Layout.Footer className="px-3 py-2 border-t border-(--border-subtle) text-xs text-(--text-secondary)">
          {L({ ko: '푸터', en: 'Footer', ja: 'フッター' })}
        </Layout.Footer>
      </Layout>
    ),
    modal: (
      <Modal
        trigger={L({ ko: '모달 열기', en: 'Open modal', ja: 'モーダルを開く' })}
        title={L({ ko: '변경 사항 저장', en: 'Save changes', ja: '変更を保存' })}
      >
        <p className="text-sm text-(--text-secondary)">
          {L({ ko: '저장하면 모든 화면에 바로 적용됩니다.', en: 'Saving applies to every screen right away.', ja: '保存するとすべての画面にすぐ反映されます。' })}
        </p>
      </Modal>
    ),
    nav: (
      <Nav variant="pills" size="sm" aria-label={L({ ko: '탐색 예시', en: 'Navigation example', ja: 'ナビゲーション例' })}>
        {[
          { id: 'overview', label: L({ ko: '개요', en: 'Overview', ja: '概要' }) },
          { id: 'activity', label: L({ ko: '활동', en: 'Activity', ja: 'アクティビティ' }) },
          { id: 'settings', label: L({ ko: '설정', en: 'Settings', ja: '設定' }) },
        ].map((item) => (
          <NavItem key={item.id}>
            <NavLink asButton active={navPreview === item.id} onClick={() => setNavPreview(item.id)}>
              {item.label}
            </NavLink>
          </NavItem>
        ))}
      </Nav>
    ),
    navbar: (
      <Navbar className="border border-(--border-subtle) rounded-(--radius-sm) overflow-hidden" innerClassName="h-12 px-3">
        <NavbarBrand>AtomSystem</NavbarBrand>
        <NavbarNav>
          <NavbarLink href="#component-live-gallery">{L({ ko: '문서', en: 'Docs', ja: 'ドキュメント' })}</NavbarLink>
        </NavbarNav>
        <NavbarActions>
          <Badge variant="active">v{ATOM_VERSION}</Badge>
        </NavbarActions>
      </Navbar>
    ),
    offcanvas: (
      <Offcanvas
        trigger={L({ ko: '서랍 열기', en: 'Open drawer', ja: 'ドロワーを開く' })}
        title={L({ ko: '필터', en: 'Filters', ja: 'フィルター' })}
        description={L({ ko: '조건을 골라 목록을 좁힙니다.', en: 'Pick conditions to narrow the list.', ja: '条件を選んでリストを絞ります。' })}
      >
        <Checkbox label={L({ ko: '진행 중만 보기', en: 'In progress only', ja: '進行中のみ表示' })} checked={checked} onChange={() => setChecked(!checked)} />
      </Offcanvas>
    ),
    pagination: <Pagination defaultPage={2} totalPages={5} />,
    progress: <Progress value={65} variant="success" />,
    radio: (
      <RadioGroup
        value={checked ? 'a' : 'b'}
        onChange={(v) => setChecked(v === 'a')}
        options={[
          { value: 'a', label: L({ ko: '선택지 A', en: 'Option A', ja: '選択肢 A' }) },
          { value: 'b', label: L({ ko: '선택지 B', en: 'Option B', ja: '選択肢 B' }) },
        ]}
      />
    ),
    rating: <Rating value={rating} onChange={setRating} />,
    select: (
      <Select
        options={[
          { value: 'a', label: L({ ko: '옵션 A', en: 'Option A', ja: 'オプション A' }) },
          { value: 'b', label: L({ ko: '옵션 B', en: 'Option B', ja: 'オプション B' }) },
        ]}
      />
    ),
    eyebrow: (
      <Eyebrow tone="primary">{L({ ko: '새 기능', en: 'New feature', ja: '新機能' })}</Eyebrow>
    ),
    heading: (
      <Heading as="h3" size="display-sm">
        {L({ ko: '홈페이지 헤드라인', en: 'Homepage headline', ja: 'ホームページヘッドライン' })}
      </Heading>
    ),
    text: (
      <Text size="lead" measure="narrow">
        {L({
          ko: '리드 문장은 measure 토큰으로 가독 폭이 제한됩니다.',
          en: 'Lead copy is capped at a readable measure.',
          ja: 'リード文は measure トークンで読みやすい幅に制限されます。',
        })}
      </Text>
    ),
    media: (
      <Media
        aspect="16/9"
        bordered
        caption={L({
          ko: '제품 스크린샷 캡션',
          en: 'Product screenshot caption',
          ja: '製品スクリーンショットのキャプション',
        })}
      >
        <Text size="small" align="center">
          {L({ ko: '16/9 미디어 프레임', en: '16/9 media frame', ja: '16/9 メディアフレーム' })}
        </Text>
      </Media>
    ),
    footer: (
      <Footer
        brand="AtomSystem"
        description={L({
          ko: '토큰에서 컴포넌트까지',
          en: 'From tokens to components',
          ja: 'トークンからコンポーネントまで',
        })}
        columns={[
          {
            title: L({ ko: '제품', en: 'Product', ja: '製品' }),
            links: [
              { label: L({ ko: '기능', en: 'Features', ja: '機能' }), href: '/features' },
              { label: L({ ko: '가격', en: 'Pricing', ja: '料金' }), href: '/pricing' },
            ],
          },
          {
            title: L({ ko: '회사', en: 'Company', ja: '会社' }),
            links: [{ label: L({ ko: '소개', en: 'About', ja: '概要' }), href: '/about' }],
          },
        ]}
        copyright="© 2026 AtomSystem"
      />
    ),
    section: (
      <Section surface="subtle" bordered spacing="sm">
        <Text size="small">
          {L({ ko: 'surface 밴드 섹션', en: 'Surface band section', ja: 'サーフェス帯セクション' })}
        </Text>
      </Section>
    ),
    split: (
      <Split ratio="40-60" gap="4">
        <Text size="small">
          {L({ ko: '텍스트 40', en: 'Text 40', ja: 'テキスト 40' })}
        </Text>
        <Text size="small">
          {L({ ko: '미디어 60', en: 'Media 60', ja: 'メディア 60' })}
        </Text>
      </Split>
    ),
    grid: (
      <Grid cols={3} gap="3">
        <Text size="small">{L({ ko: '카드 1', en: 'Card 1', ja: 'カード 1' })}</Text>
        <Text size="small">{L({ ko: '카드 2', en: 'Card 2', ja: 'カード 2' })}</Text>
        <Text size="small">{L({ ko: '카드 3', en: 'Card 3', ja: 'カード 3' })}</Text>
      </Grid>
    ),
    stack: (
      <Stack direction="horizontal" gap="3" align="center" wrap>
        <Text size="small">{L({ ko: '항목 1', en: 'Item 1', ja: '項目 1' })}</Text>
        <Text size="small">{L({ ko: '항목 2', en: 'Item 2', ja: '項目 2' })}</Text>
        <Text size="small">{L({ ko: '항목 3', en: 'Item 3', ja: '項目 3' })}</Text>
      </Stack>
    ),
    separator: (
      <div className="flex flex-col gap-3 text-sm text-(--text-secondary)">
        <span>{L({ ko: '위 영역', en: 'Above', ja: '上の領域' })}</span>
        <Separator />
        <span>{L({ ko: '아래 영역', en: 'Below', ja: '下の領域' })}</span>
      </div>
    ),
    sheet: (
      <Sheet
        trigger={L({ ko: '시트 열기', en: 'Open sheet', ja: 'シートを開く' })}
        title={L({ ko: '빠른 작업', en: 'Quick actions', ja: 'クイックアクション' })}
      >
        <p className="text-sm text-(--text-secondary)">
          {L({ ko: '모바일 하단에서 올라오는 액션 시트입니다.', en: 'An action sheet that rises from the bottom on mobile.', ja: 'モバイル下部から上がるアクションシートです。' })}
        </p>
      </Sheet>
    ),
    sidebar: (
      <Sidebar width="100%" className="border border-(--border-subtle) rounded-(--radius-sm) overflow-hidden">
        <SidebarHeader className="px-3 py-2 text-sm font-semibold text-(--text-primary)">AtomSystem</SidebarHeader>
        <SidebarContent>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton active>{L({ ko: '대시보드', en: 'Dashboard', ja: 'ダッシュボード' })}</SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton>{L({ ko: '설정', en: 'Settings', ja: '設定' })}</SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarContent>
      </Sidebar>
    ),
    skeleton: <Skeleton />,
    slider: <Slider defaultValue={40} aria-label={L({ ko: '슬라이더', en: 'Slider', ja: 'スライダー' })} />,
    stepper: <Stepper steps={[L({ ko: '접수', en: 'Received', ja: '受付' }), L({ ko: '진행', en: 'In progress', ja: '進行' }), L({ ko: '완료', en: 'Done', ja: '完了' })]} current={1} />,
    switch: <Switch aria-label={L({ ko: '알림 받기', en: 'Receive notifications', ja: '通知を受け取る' })} checked={checked} onCheckedChange={setChecked} />,
    table: (
      <Table regionLabel={L({ ko: '컴포넌트 상태 표', en: 'Component status table', ja: 'コンポーネント状態表' })}>
        <TableHeader>
          <TableRow>
            <TableHead>{L({ ko: '이름', en: 'Name', ja: '名前' })}</TableHead>
            <TableHead>{L({ ko: '상태', en: 'Status', ja: '状態' })}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell>Button</TableCell>
            <TableCell>
              <Badge variant="success">{L({ ko: '완료', en: 'Done', ja: '完了' })}</Badge>
            </TableCell>
          </TableRow>
          <TableRow>
            <TableCell>Input</TableCell>
            <TableCell>
              <Badge variant="warning">{L({ ko: '주의', en: 'Warning', ja: '注意' })}</Badge>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    ),
    tabs: (
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="all">{L({ ko: '전체', en: 'All', ja: 'すべて' })}</TabsTrigger>
          <TabsTrigger value="doing">{L({ ko: '진행 중', en: 'In progress', ja: '進行中' })}</TabsTrigger>
          <TabsTrigger value="done">{L({ ko: '완료', en: 'Done', ja: '完了' })}</TabsTrigger>
        </TabsList>
      </Tabs>
    ),
    textarea: <Textarea placeholder={L({ ko: '메모를 입력하세요', en: 'Enter a memo', ja: 'メモを入力' })} />,
    'theme-switcher': <ThemeSwitcher variant="compact" persistKey={false} />,
    toast: (
      <Toast
        inline
        variant="success"
        title={L({ ko: '저장 완료', en: 'Saved', ja: '保存完了' })}
        description={L({ ko: '변경 사항이 적용됐습니다.', en: 'Your changes are live.', ja: '変更が反映されました。' })}
      />
    ),
    'toggle-group': (
      <ToggleGroup
        options={[
          { value: 'day', label: L({ ko: '일간', en: 'Daily', ja: '日間' }) },
          { value: 'week', label: L({ ko: '주간', en: 'Weekly', ja: '週間' }) },
        ]}
        value={toggle}
        onChange={setToggle}
      />
    ),
    'token-select': (
      <TokenSelect
        placeholder={L({ ko: '토큰 검색', en: 'Search tokens', ja: 'トークン検索' })}
        options={[
          { id: '--atom-color-primary', name: 'Color Primary', value: 'var(--atom-color-primary)', category: 'color' },
          { id: '--atom-color-success', name: 'Color Success', value: 'var(--atom-color-success)', category: 'color' },
          { id: '--atom-radius-md', name: 'Radius Md', value: 'var(--atom-radius-md)', category: 'radius' },
        ]}
      />
    ),
    tooltip: (
      <Tooltip content={L({ ko: '도움말입니다', en: 'Help text', ja: 'ヘルプです' })}>
        <Button variant="secondary" componentType="outline">
          {L({ ko: '올려보세요', en: 'Hover me', ja: 'ホバーしてみて' })}
        </Button>
      </Tooltip>
    ),
    tree: (
      <Tree
        defaultExpandedIds={['components']}
        data={[
          {
            id: 'components',
            label: 'components',
            children: [
              { id: 'ui', label: 'ui' },
              { id: 'docs', label: 'docs' },
            ],
          },
          { id: 'tokens', label: 'tokens' },
        ]}
      />
    ),
  };

  return (
    <section id="component-live-gallery" data-testid="component-live-gallery" className="flex-1 min-w-0 w-full bg-(--bg-primary) text-(--text-primary)">
      <div className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-(--text-primary) mb-2">
          {L({ ko: '컴포넌트 — 라이브 프리뷰', en: 'Components — live previews', ja: 'コンポーネント — ライブプレビュー' })}
        </h1>
        <p className="text-sm text-(--text-secondary) max-w-2xl leading-relaxed">
          {L({
            ko: `등록된 컴포넌트 ${LIVE_GALLERY_IDS.length}종을 실제 컴포넌트로 렌더링합니다. 카드를 열면 props·토큰·코드를 볼 수 있고, 설치 명령은 한 번에 복사됩니다.`,
            en: `All ${LIVE_GALLERY_IDS.length} registered components, rendered live. Open one for props, tokens, and code; copy its install command in one click.`,
            ja: `登録コンポーネント${LIVE_GALLERY_IDS.length}種を実際のコンポーネントで描画します。開くとprops・トークン・コードが見られ、インストールコマンドはワンクリックでコピーできます。`,
          })}
        </p>
      </div>

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-y border-(--border-subtle) py-3 mb-6">
        <Nav variant="pills" size="sm" aria-label={L({ ko: '컴포넌트 카테고리', en: 'Component categories', ja: 'コンポーネントカテゴリー' })}>
          {CATEGORIES.map((id) => {
            const count = id === 'all' ? LIVE_GALLERY_IDS.length : LIVE_GALLERY_IDS.filter((c) => COMPONENT_META[c].category === id).length;
            return (
              <NavItem key={id}>
                <NavLink asButton active={category === id} onClick={() => setCategory(id)}>
                  {categoryLabel(id)}
                  <span className="ml-1 font-mono text-xs opacity-60">({count})</span>
                </NavLink>
              </NavItem>
            );
          })}
        </Nav>
        <div className="shrink-0">
          <Input
            data-testid="component-gallery-search"
            type="text"
            leftIcon={<Search className="w-3.5 h-3.5 text-(--text-secondary)" />}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={L({ ko: '컴포넌트 검색', en: 'Search components', ja: 'コンポーネント検索' })}
            aria-label={L({ ko: '컴포넌트 검색', en: 'Search components', ja: 'コンポーネント検索' })}
            className="w-full sm:w-64 text-xs py-1.5 h-auto"
          />
        </div>
      </div>

      <p className="text-xs text-(--text-secondary) mb-4" role="status">
        {L({
          ko: `${visibleIds.length}종 표시 중`,
          en: `Showing ${visibleIds.length} components`,
          ja: `${visibleIds.length}種を表示中`,
        })}
      </p>

      {visibleIds.length === 0 ? (
        <div className="py-16 text-center rounded-(--radius) border border-dashed border-(--border-subtle)">
          <h2 className="text-sm font-semibold text-(--text-primary)">
            {L({ ko: '검색 결과가 없습니다', en: 'No components found', ja: '検索結果がありません' })}
          </h2>
          <p className="text-xs text-(--text-secondary) mt-1">
            {L({ ko: '카테고리나 검색어를 변경해 보세요.', en: 'Try a different category or search query.', ja: 'カテゴリーや検索キーワードを変更してみてください。' })}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {visibleIds.map((id) => (
            <article
              key={id}
              data-component-preview={id}
              className="flex flex-col min-w-0 border border-(--border-subtle) rounded-(--radius) bg-(--bg-primary) overflow-hidden"
            >
              <header className="flex items-center justify-between gap-3 px-4 py-3 border-b border-(--border-subtle)">
                <div className="min-w-0">
                  <Link href={`/components/${id}`} className="text-sm font-semibold text-(--text-primary) hover:text-(--accent-primary)">
                    {COMPONENT_META[id].name}
                  </Link>
                  <p className="font-mono text-xs text-(--text-secondary) truncate">{id}</p>
                </div>
                <Badge>{categoryLabel(COMPONENT_META[id].category)}</Badge>
              </header>
              <div className="flex-1 min-w-0 overflow-x-auto p-4 bg-(--bg-secondary)">{previews[id]}</div>
              <footer className="flex flex-col gap-2 px-4 py-3 border-t border-(--border-subtle)">
                <code className="font-mono text-xs text-(--text-secondary) break-all">npx atomsystem add {id}</code>
                <Button
                  variant="secondary"
                  componentType="outline"
                  size="sm"
                  onClick={() => copyAddCommand(id)}
                  aria-label={L({
                    ko: `${COMPONENT_META[id].name} 설치 명령 복사`,
                    en: `Copy install command for ${COMPONENT_META[id].name}`,
                    ja: `${COMPONENT_META[id].name}のインストールコマンドをコピー`,
                  })}
                  className="self-end flex items-center gap-1.5"
                >
                  {copiedId === id ? <Check className="w-3.5 h-3.5 text-(--atom-color-success)" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedId === id
                    ? L({ ko: '복사됨', en: 'Copied', ja: 'コピー済み' })
                    : L({ ko: '복사', en: 'Copy', ja: 'コピー' })}
                </Button>
              </footer>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
