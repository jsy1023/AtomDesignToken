'use client';

import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useLocale } from 'next-intl';
import { Card, Button, Input } from '../ui';
import {
  Send,
  Bot,
  User,
} from 'lucide-react';

type Locale = 'ko' | 'en' | 'ja';

interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
}

const getQuickPrompts = (locale: Locale): string[] => ({
  ko: [
    '디자인 토큰 어떻게 설정하나요?',
    '4pt 그리드 스페이싱 규칙',
    '다크모드 컬러 전환',
    '0KB 런타임 CSS 빌드',
  ],
  en: [
    'How do I configure design tokens?',
    '4pt grid spacing rules',
    'Dark mode color switching',
    '0KB runtime CSS build',
  ],
  ja: [
    'デザイントークンの設定方法は？',
    '4ptグリッドスペーシング規則',
    'ダークモードのカラー切替',
    '0KBランタイムCSSビルド',
  ],
}[locale]);

const getInitialMessages = (locale: Locale): ChatMessage[] => {
  const copy = {
    ko: {
      m1: '안녕하세요. 디자인 토큰 AI 어시스턴트입니다. 색상 시스템, 스페이싱 규격, 레이아웃에 관해 궁금한 점을 질문해보세요.',
      m2: '브랜드 primary 색상 토큰을 어떻게 바꾸나요?',
      m3: '우측 상단의 테마 에디터를 열거나, :root의 --atom-primary CSS 변수를 원하는 색상 코드로 지정하면 즉시 모든 컴포넌트에 반영됩니다.',
    },
    en: {
      m1: 'Hello! I am the Design Token AI Assistant. Ask me anything about color systems, spacing specs, or layouts.',
      m2: 'How do I change the brand primary color token?',
      m3: 'Open the Theme Editor in the top right or set the --atom-primary CSS variable on :root to your desired color—every component updates immediately.',
    },
    ja: {
      m1: 'こんにちは。デザイントークンAIアシスタントです。カラーシステム、スペーシングルール、レイアウトについて何でもご質問ください。',
      m2: 'ブランドのprimaryカラートークンはどのように変更しますか？',
      m3: '右上のテーマエディターを開くか、:rootの--atom-primary CSS変数に任意のカラーコードを指定すると、すべてのコンポーネントに即座に反映されます。',
    },
  }[locale];

  return [
    { id: 'm1', sender: 'assistant', text: copy.m1, timestamp: '10:00 AM' },
    { id: 'm2', sender: 'user', text: copy.m2, timestamp: '10:01 AM' },
    { id: 'm3', sender: 'assistant', text: copy.m3, timestamp: '10:01 AM' },
  ];
};

const getChatCopy = (locale: Locale) => {
  const getLocalized = (ko: string, en: string, ja: string) => ({ ko, en, ja }[locale]);

  return {
    title: getLocalized('디자인 토큰 어시스턴트', 'Design Token Assistant', 'デザイントークンアシスタント'),
    subtitle: getLocalized('온디맨드 응답', 'On-demand response', 'オンデマンド応答'),
    reset: getLocalized('대화 초기화', 'Reset Chat', '会話をリセット'),
    thinking: getLocalized('확인 중...', 'Thinking...', '確認中...'),
    placeholder: getLocalized('디자인 시스템이나 토큰 규칙에 관해 질문하세요...', 'Ask about design system or token rules...', 'デザインシステムやトークン規則について質問してください...'),
    send: getLocalized('전송', 'Send', '送信'),
    primaryReply: getLocalized(
      'Primary 브랜드 토큰은 css/atom-ui.css의 --atom-primary 변수로 선언되어 있으며, Tailwind v4 및 런타임 없는 순수 CSS로 상속됩니다.',
      'The Primary brand token is declared as --atom-primary in css/atom-ui.css and inherited via Tailwind v4 and zero-runtime pure CSS.',
      'Primaryブランドトークンはcss/atom-ui.cssの--atom-primary変数として宣言されており、Tailwind v4とゼロランタイムの純粋なCSSで継承されます。'
    ),
    spacingReply: getLocalized(
      '스페이싱 토큰은 4px 배수 규격(--atom-space-1: 4px, --atom-space-2: 8px, --atom-space-4: 16px)으로 엄격히 관리됩니다.',
      'Spacing tokens are strictly managed on a 4px scale (--atom-space-1: 4px, --atom-space-2: 8px, --atom-space-4: 16px).',
      'スペーシングトークンは4px倍数の規格（--atom-space-1: 4px、--atom-space-2: 8px、--atom-space-4: 16px）で厳密に管理されています。'
    ),
    darkReply: getLocalized(
      '최상위 html 태그의 data-theme="dark" 속성을 통해 라이트/다크 시맨틱 토큰 매트릭스가 즉시 스위칭됩니다.',
      'The light/dark semantic token matrix switches instantaneously via the data-theme="dark" attribute on the root html element.',
      '最上位のhtmlタグのdata-theme="dark"属性により、ライト／ダークのセマンティックトークンマトリックスが即座に切り替わります。'
    ),
    defaultReply: (text: string) => getLocalized(
      `"${text}"에 대한 디자인 토큰 가이드입니다. AtomDesignToken의 W3C DTCG 표준 규격에 따라 모든 변수는 CSS 변수(--atom-*)로 안전하게 컴파일됩니다.`,
      `Here is the design token guide for "${text}". Following AtomDesignToken's W3C DTCG standard, all variables compile safely to CSS variables (--atom-*).`,
      `「${text}」に関するデザイントークンガイドです。AtomDesignTokenのW3C DTCG標準に基づき、すべての変数はCSS変数（--atom-*）へ安全にコンパイルされます。`
    ),
  };
};

export function InteractiveChatBlock() {
  const rawLocale = useLocale();
  const locale: Locale = rawLocale === 'ko' || rawLocale === 'ja' || rawLocale === 'en' ? rawLocale : 'en';
  const t = useMemo(() => getChatCopy(locale), [locale]);
  const quickPrompts = useMemo(() => getQuickPrompts(locale), [locale]);
  const initialMessages = useMemo(() => getInitialMessages(locale), [locale]);

  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [inputVal, setInputVal] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMessages(initialMessages);
  }, [initialMessages]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  const handleSend = (textToSend?: string) => {
    const text = textToSend || inputVal;
    if (!text.trim()) return;

    const now = new Date();
    const timeStr = `${now.getHours()}:${String(now.getMinutes()).padStart(2, '0')}`;

    const newMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: text,
      timestamp: timeStr,
    };

    setMessages((prev) => [...prev, newMsg]);
    if (!textToSend) setInputVal('');
    setIsTyping(true);

    setTimeout(() => {
      let replyText = t.defaultReply(text);
      const lower = text.toLowerCase();
      const colorKeywords = { ko: ['색상'], en: ['primary', 'color'], ja: ['カラー'] };
      const spacingKeywords = { ko: ['그리드', '스페이싱'], en: ['grid', 'spacing'], ja: ['グリッド', 'スペーシング'] };
      const darkKeywords = { ko: ['다크'], en: ['dark'], ja: ['ダーク'] };
      const matchesAny = (kw: { ko: string[]; en: string[]; ja: string[] }) =>
        [...kw.ko, ...kw.en, ...kw.ja].some((k) => lower.includes(k));

      if (matchesAny(colorKeywords)) {
        replyText = t.primaryReply;
      } else if (matchesAny(spacingKeywords)) {
        replyText = t.spacingReply;
      } else if (matchesAny(darkKeywords)) {
        replyText = t.darkReply;
      }

      const newBotMsg: ChatMessage = {
        id: `bot-${Date.now()}`,
        sender: 'assistant',
        text: replyText,
        timestamp: timeStr,
      };

      setMessages((prev) => [...prev, newBotMsg]);
      setIsTyping(false);
    }, 800);
  };

  return (
    <Card className="flex flex-col h-[480px] overflow-hidden bg-(--bg-primary) border border-(--border-subtle) transition-colors">
      {/* 1. Chat Header */}
      <div className="px-4 py-3 border-b border-(--border-subtle) flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-(--radius-sm) bg-(--bg-secondary) border border-(--border-subtle) text-(--text-primary) flex items-center justify-center font-bold text-xs">
            <Bot className="w-3.5 h-3.5" />
          </div>
          <div>
            <div className="text-xs font-semibold text-(--text-primary)">
              {t.title}
            </div>
            <div className="text-[11px] text-(--text-muted)">{t.subtitle}</div>
          </div>
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={() => setMessages(initialMessages.slice(0, 1))}
          className="text-xs py-1 px-2.5 h-auto"
        >
          {t.reset}
        </Button>
      </div>

      {/* 2. Messages Scroll Area */}
      <div ref={scrollRef} className="flex-1 p-4 overflow-y-auto space-y-3.5 bg-(--bg-primary)">
        {messages.map((m) => {
          const isUser = m.sender === 'user';
          return (
            <div
              key={m.id}
              className={`flex items-start gap-2.5 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
            >
              <div
                className={`w-6 h-6 rounded-(--radius-sm) flex items-center justify-center text-xs shrink-0 ${
                  isUser
                    ? 'bg-(--text-primary) text-(--bg-primary)'
                    : 'bg-(--bg-secondary) text-(--text-primary) border border-(--border-subtle)'
                }`}
              >
                {isUser ? <User className="w-3 h-3" /> : <Bot className="w-3 h-3" />}
              </div>

              <div className={`max-w-[75%] space-y-1 ${isUser ? 'items-end' : 'items-start'}`}>
                <div
                  className={`p-3 rounded-(--radius) text-xs leading-relaxed ${
                    isUser
                      ? 'bg-(--text-primary) text-(--bg-primary) font-medium'
                      : 'bg-(--bg-secondary) text-(--text-primary) border border-(--border-subtle)'
                  }`}
                >
                  {m.text}
                </div>
                <div className={`text-[11px] text-(--text-muted) px-1 ${isUser ? 'text-right' : 'text-left'}`}>
                  {m.timestamp}
                </div>
              </div>
            </div>
          );
        })}

        {isTyping && (
          <div className="flex items-center gap-2 text-xs text-(--text-muted)">
            <Bot className="w-3.5 h-3.5" />
            <span>{t.thinking}</span>
          </div>
        )}
      </div>

      {/* 3. Quick Suggestion Pills */}
      <div className="px-3 py-2 border-t border-(--border-subtle) flex items-center gap-1.5 overflow-x-auto scrollbar-none">
        {quickPrompts.map((q, idx) => (
          <Button
            key={idx}
            variant="secondary"
            size="sm"
            onClick={() => handleSend(q)}
            className="shrink-0 text-xs py-1 px-2.5 h-auto whitespace-nowrap"
          >
            {q}
          </Button>
        ))}
      </div>

      {/* 4. Bottom Input Bar composed with Input & Button */}
      <div className="p-3 border-t border-(--border-subtle) bg-(--bg-primary)">
        <div className="flex items-center gap-2">
          <Input
            type="text"
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder={t.placeholder}
            className="flex-1 text-xs"
          />
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={() => handleSend()}
            aria-label={t.send}
            title={t.send}
            className="p-2 h-auto"
          >
            <Send className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>
    </Card>
  );
}
