'use client';

import React from 'react';
import { Link } from '@/i18n/routing';
import { useI18n } from '@/lib/i18n';
import { useIsLocalHost } from '@/lib/hooks/useIsLocalHost';
import { Header } from '@/components/Header';
import { Button, Card } from '@/components/ui';
import { Lock, ArrowLeft, Terminal } from 'lucide-react';

interface LocalOnlyGuardProps {
  children: React.ReactNode;
  pageLabel?: string;
}

export function LocalOnlyGuard({ children, pageLabel }: LocalOnlyGuardProps) {
  const { isLocalHost, checked } = useIsLocalHost();
  const { locale } = useI18n();

  if (!checked) {
    return (
      <div className="min-h-screen bg-(--bg-primary) text-(--text-primary) flex flex-col">
        <Header />
        <div className="flex-1 flex items-center justify-center text-xs text-(--text-muted)">
          Loading...
        </div>
      </div>
    );
  }

  if (isLocalHost) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen bg-(--bg-primary) text-(--text-primary) flex flex-col">
      <Header />
      <main className="flex-1 flex items-center justify-center p-6">
        <Card className="max-w-md w-full p-6 sm:p-8 text-center space-y-5 border border-(--border-subtle) bg-(--bg-primary)">
          <div className="w-12 h-12 rounded-full bg-(--bg-secondary) border border-(--border-subtle) flex items-center justify-center mx-auto text-(--accent-primary)">
            <Lock className="w-5 h-5" />
          </div>

          <div className="space-y-2">
            <h1 className="text-lg font-bold text-(--text-primary)">
              {locale === 'en'
                ? `${pageLabel || 'This page'} is available on localhost only`
                : locale === 'ja'
                ? `${pageLabel || 'このページ'}はローカル環境限定です`
                : `${pageLabel || '이 페이지'}는 현재 로컬 환경에서만 제공됩니다`}
            </h1>
            <p className="text-xs sm:text-sm text-(--text-secondary) leading-relaxed">
              {locale === 'en'
                ? 'Run the project locally to inspect and test this section.'
                : locale === 'ja'
                ? 'ローカル環境で起動するとこのセクションを確認・テストできます。'
                : '로컬 개발 서버(localhost)에서 실행하시면 전체 내용을 확인하고 테스트할 수 있습니다.'}
            </p>
          </div>

          <div className="flex items-center justify-center gap-2 px-3 py-2 rounded-(--radius-sm) bg-(--bg-secondary) border border-(--border-subtle) font-mono text-xs text-(--text-primary)">
            <Terminal className="w-3.5 h-3.5 text-(--accent-primary)" />
            <span>npm run dev</span>
          </div>

          <div className="flex items-center justify-center gap-2 pt-1">
            <Link href="/">
              <Button variant="primary" size="sm" className="gap-1.5 text-xs">
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{locale === 'en' ? 'Back to Home' : locale === 'ja' ? 'ホームへ戻る' : '홈으로 돌아가기'}</span>
              </Button>
            </Link>
            <Link href="/guide">
              <Button variant="outline" size="sm" className="text-xs">
                Docs
              </Button>
            </Link>
          </div>
        </Card>
      </main>
    </div>
  );
}
