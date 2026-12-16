'use client';

import React, { useState } from 'react';
import { Link } from '@/i18n/routing';
import { useI18n } from '@/lib/i18n';
import {
  Accordion,
  Alert,
  Avatar,
  Badge,
  BottomNav,
  Breadcrumb,
  Button,
  Card,
  Checkbox,
  Combobox,
  DatePicker,
  DropdownMenu,
  Input,
  Pagination,
  Progress,
  RadioGroup,
  Rating,
  Select,
  Separator,
  Skeleton,
  Slider,
  Stepper,
  Switch,
  Tabs,
  TabsList,
  TabsTrigger,
  Textarea,
  ToggleGroup,
  Tooltip,
} from '@/components/ui';

export const LIVE_GALLERY_IDS = [
  'button',
  'input',
  'card',
  'badge',
  'avatar',
  'checkbox',
  'switch',
  'radio',
  'select',
  'textarea',
  'tabs',
  'alert',
  'progress',
  'skeleton',
  'separator',
  'breadcrumb',
  'pagination',
  'accordion',
  'tooltip',
  'dropdown-menu',
  'date-picker',
  'stepper',
  'rating',
  'toggle-group',
  'combobox',
  'slider',
  'bottom-nav',
] as const;

export function ComponentLiveGallery() {
  const { locale } = useI18n();
  const [tab, setTab] = useState('all');
  const [checked, setChecked] = useState(true);
  const [rating, setRating] = useState(4);
  const [toggle, setToggle] = useState('day');
  const [nav, setNav] = useState('today');

  const previews: Record<(typeof LIVE_GALLERY_IDS)[number], React.ReactNode> = {
    button: (
      <div>
        <Button variant="primary">저장하기</Button>{' '}
        <Button variant="secondary" componentType="outline">
          취소
        </Button>
      </div>
    ),
    input: <Input placeholder="이메일을 입력하세요" />,
    card: (
      <Card>
        <Badge variant="success">진행 중</Badge>
        <p>카드 안에 실제 컴포넌트가 들어갑니다.</p>
      </Card>
    ),
    badge: (
      <div>
        <Badge variant="active">활성</Badge> <Badge variant="success">완료</Badge>{' '}
        <Badge variant="warning">주의</Badge>
      </div>
    ),
    avatar: <Avatar fallback="정" />,
    checkbox: <Checkbox label="매일 반복" checked={checked} onChange={() => setChecked(!checked)} />,
    switch: <Switch checked={checked} onCheckedChange={setChecked} />,
    radio: (
      <RadioGroup
        value={checked ? 'a' : 'b'}
        onChange={(v) => setChecked(v === 'a')}
        options={[
          { value: 'a', label: '선택지 A' },
          { value: 'b', label: '선택지 B' },
        ]}
      />
    ),
    select: (
      <Select
        options={[
          { value: 'a', label: '옵션 A' },
          { value: 'b', label: '옵션 B' },
        ]}
      />
    ),
    textarea: <Textarea placeholder="메모를 입력하세요" />,
    tabs: (
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="all">전체</TabsTrigger>
          <TabsTrigger value="doing">진행 중</TabsTrigger>
          <TabsTrigger value="done">완료</TabsTrigger>
        </TabsList>
      </Tabs>
    ),
    alert: <Alert variant="info" title="안내" description="변경 사항은 저장 후 적용됩니다." />,
    progress: <Progress value={65} variant="success" />,
    skeleton: <Skeleton />,
    separator: <Separator />,
    breadcrumb: <Breadcrumb items={[{ label: '홈' }, { label: '설정' }]} />,
    pagination: <Pagination currentPage={2} totalPages={5} />,
    accordion: (
      <Accordion
        items={[
          { id: 'a', title: '질문 1', content: '답변 내용입니다.' },
          { id: 'b', title: '질문 2', content: '두 번째 답변입니다.' },
        ]}
      />
    ),
    tooltip: (
      <Tooltip content="도움말입니다">
        <Button variant="secondary" componentType="outline">
          올려보세요
        </Button>
      </Tooltip>
    ),
    'dropdown-menu': (
      <DropdownMenu
        trigger={<Button variant="secondary" componentType="outline">메뉴</Button>}
        items={[
          { id: 'edit', label: '수정' },
          { id: 'delete', label: '삭제' },
        ]}
      />
    ),
    'date-picker': <DatePicker label="날짜" />,
    stepper: <Stepper steps={['접수', '진행', '완료']} current={1} />,
    rating: <Rating value={rating} onChange={setRating} />,
    'toggle-group': (
      <ToggleGroup
        options={[
          { value: 'day', label: '일간' },
          { value: 'week', label: '주간' },
        ]}
        value={toggle}
        onChange={setToggle}
      />
    ),
    combobox: (
      <Combobox
        options={[
          { value: 'seoul', label: '서울' },
          { value: 'busan', label: '부산' },
        ]}
        placeholder="도시 검색"
      />
    ),
    slider: <Slider value={40} aria-label="슬라이더" />,
    'bottom-nav': (
      <BottomNav
        items={[
          { id: 'today', label: '오늘' },
          { id: 'add', label: '추가' },
          { id: 'stats', label: '통계' },
        ]}
        value={nav}
        onValueChange={setNav}
      />
    ),
  };

  return (
    <section data-testid="component-live-gallery">
      <h1>
        {locale === 'en'
          ? 'Components — live previews'
          : locale === 'ja'
            ? 'コンポーネント — ライブプレビュー'
            : '컴포넌트 — 라이브 프리뷰'}
      </h1>
      <p>
        {locale === 'en'
          ? 'Every preview below is the actual component, rendered live. Open one for props, tokens, and code.'
          : locale === 'ja'
            ? '下のプレビューはすべて実際のコンポーネントです。開くとprops・トークン・コードが見られます。'
            : '아래 프리뷰는 카드가 아니라 실제 컴포넌트예요. 눌러보면 props·토큰·코드를 볼 수 있어요.'}
      </p>
      <div>
        {LIVE_GALLERY_IDS.map((id) => (
          <article key={id} data-component-preview={id}>
            <header>
              <Link href={`/components/${id}`}>{id}</Link>
              <code>npx atomsystem add {id}</code>
            </header>
            <div>{previews[id]}</div>
          </article>
        ))}
      </div>
    </section>
  );
}
