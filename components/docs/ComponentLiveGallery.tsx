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
  const L = (text: { ko: string; en: string; ja: string }) => text[locale as 'ko' | 'en' | 'ja'] ?? text.en;
  const [tab, setTab] = useState('all');
  const [checked, setChecked] = useState(true);
  const [rating, setRating] = useState(4);
  const [toggle, setToggle] = useState('day');
  const [nav, setNav] = useState('today');

  const previews: Record<(typeof LIVE_GALLERY_IDS)[number], React.ReactNode> = {
    button: (
      <div>
        <Button variant="primary">{L({ ko: '저장하기', en: 'Save', ja: '保存' })}</Button>{' '}
        <Button variant="secondary" componentType="outline">
          {L({ ko: '취소', en: 'Cancel', ja: 'キャンセル' })}
        </Button>
      </div>
    ),
    input: <Input placeholder={L({ ko: '이메일을 입력하세요', en: 'Enter your email', ja: 'メールを入力' })} />,
    card: (
      <Card>
        <Badge variant="success">{L({ ko: '진행 중', en: 'In progress', ja: '進行中' })}</Badge>
        <p>{L({ ko: '카드 안에 실제 컴포넌트가 들어갑니다.', en: 'Real components inside the card.', ja: 'カード内に実際のコンポーネントが入ります。' })}</p>
      </Card>
    ),
    badge: (
      <div>
        <Badge variant="active">{L({ ko: '활성', en: 'Active', ja: '有効' })}</Badge> <Badge variant="success">{L({ ko: '완료', en: 'Done', ja: '完了' })}</Badge>{' '}
        <Badge variant="warning">{L({ ko: '주의', en: 'Warning', ja: '注意' })}</Badge>
      </div>
    ),
    avatar: <Avatar fallback={L({ ko: '정', en: 'J', ja: 'J' })} />,
    checkbox: <Checkbox label={L({ ko: '매일 반복', en: 'Repeat daily', ja: '毎日繰り返す' })} checked={checked} onChange={() => setChecked(!checked)} />,
    switch: <Switch aria-label={L({ ko: '알림 받기', en: 'Receive notifications', ja: '通知を受け取る' })} checked={checked} onCheckedChange={setChecked} />,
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
    select: (
      <Select
        options={[
          { value: 'a', label: L({ ko: '옵션 A', en: 'Option A', ja: 'オプション A' }) },
          { value: 'b', label: L({ ko: '옵션 B', en: 'Option B', ja: 'オプション B' }) },
        ]}
      />
    ),
    textarea: <Textarea placeholder={L({ ko: '메모를 입력하세요', en: 'Enter a memo', ja: 'メモを入力' })} />,
    tabs: (
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="all">{L({ ko: '전체', en: 'All', ja: 'すべて' })}</TabsTrigger>
          <TabsTrigger value="doing">{L({ ko: '진행 중', en: 'In progress', ja: '進行中' })}</TabsTrigger>
          <TabsTrigger value="done">{L({ ko: '완료', en: 'Done', ja: '完了' })}</TabsTrigger>
        </TabsList>
      </Tabs>
    ),
    alert: <Alert variant="info" title={L({ ko: '안내', en: 'Notice', ja: 'お知らせ' })} description={L({ ko: '변경 사항은 저장 후 적용됩니다.', en: 'Changes apply after saving.', ja: '変更は保存後に適用されます。' })} />,
    progress: <Progress value={65} variant="success" />,
    skeleton: <Skeleton />,
    separator: <Separator />,
    breadcrumb: <Breadcrumb items={[{ label: L({ ko: '홈', en: 'Home', ja: 'ホーム' }) }, { label: L({ ko: '설정', en: 'Settings', ja: '設定' }) }]} />,
    pagination: <Pagination defaultPage={2} totalPages={5} />,
    accordion: (
      <Accordion
        items={[
          { id: 'a', title: L({ ko: '질문 1', en: 'Question 1', ja: '質問 1' }), content: L({ ko: '답변 내용입니다.', en: 'Answer text.', ja: '回答内容です。' }) },
          { id: 'b', title: L({ ko: '질문 2', en: 'Question 2', ja: '質問 2' }), content: L({ ko: '두 번째 답변입니다.', en: 'Second answer.', ja: '2つ目の回答です。' }) },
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
    'dropdown-menu': (
      <DropdownMenu
        trigger={<Button variant="secondary" componentType="outline">{L({ ko: '메뉴', en: 'Menu', ja: 'メニュー' })}</Button>}
        items={[
          { id: 'edit', label: L({ ko: '수정', en: 'Edit', ja: '編集' }) },
          { id: 'delete', label: L({ ko: '삭제', en: 'Delete', ja: '削除' }) },
        ]}
      />
    ),
    'date-picker': <DatePicker label={L({ ko: '날짜', en: 'Date', ja: '日付' })} />,
    stepper: <Stepper steps={[L({ ko: '접수', en: 'Received', ja: '受付' }), L({ ko: '진행', en: 'In progress', ja: '進行' }), L({ ko: '완료', en: 'Done', ja: '完了' })]} current={1} />,
    rating: <Rating value={rating} onChange={setRating} />,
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
    combobox: (
      <Combobox
        options={[
          { value: 'seoul', label: L({ ko: '서울', en: 'Seoul', ja: 'ソウル' }) },
          { value: 'busan', label: L({ ko: '부산', en: 'Busan', ja: '釜山' }) },
        ]}
        placeholder={L({ ko: '도시 검색', en: 'Search city', ja: '都市検索' })}
      />
    ),
    slider: <Slider defaultValue={40} aria-label={L({ ko: '슬라이더', en: 'Slider', ja: 'スライダー' })} />,
    'bottom-nav': (
      <BottomNav
        items={[
          { id: 'today', label: L({ ko: '오늘', en: 'Today', ja: '今日' }) },
          { id: 'add', label: L({ ko: '추가', en: 'Add', ja: '追加' }) },
          { id: 'stats', label: L({ ko: '통계', en: 'Stats', ja: '統計' }) },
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
